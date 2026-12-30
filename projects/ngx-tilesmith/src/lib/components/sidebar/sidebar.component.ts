import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    OnInit,
    afterNextRender,
    computed,
    effect,
    inject,
    input,
    linkedSignal,
    output,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { DOCUMENT, Location } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';
import {
    activeMenuGroups,
    defaultExpandedMenuGroups,
    findActiveMenuItem,
    TilesmithMenuItem,
} from './menu-item.model';
import { TilesmithMenuListComponent } from './menu-list/menu-list.component';
import { MenuNavState } from './menu-nav-state.service';
import { DEFAULT_SIDEBAR_LABELS, TilesmithSidebarLabels } from './sidebar.model';

/**
 * A router-aware, searchable navigation menu that collapses to an icon rail (`collapsible`) and turns into
 * an overlay on mobile. Nesting is recursive (`ngx-tilesmith-menu-list`); expand state lives in a
 * per-instance service, never on the `TilesmithMenuItem[]` you pass in.
 */
@Component({
    selector: 'ngx-tilesmith-sidebar',
    imports: [CdkScrollable, CdkTrapFocus, RouterLink, TilesmithIconComponent, TilesmithMenuListComponent, TilesmithTooltipDirective],
    providers: [MenuNavState],
    templateUrl: './sidebar.component.html',
    styleUrl: './sidebar.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithSidebarComponent implements OnInit {
    private readonly host = inject(ElementRef<HTMLElement>);
    private readonly document = inject(DOCUMENT);
    private readonly location = inject(Location);
    private readonly navState = inject(MenuNavState);
    private readonly breakpointObserver = inject(BreakpointObserver);
    private readonly router = inject(Router);
    private readonly injector = inject(Injector);

    private readonly drawer = viewChild.required<ElementRef<HTMLElement>>('drawer');
    readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

    // Inputs
    menuItems = input.required<TilesmithMenuItem[]>();
    title = input.required<string>();
    showBackArrow = input<boolean>(false);
    showSearchIcon = input<boolean>(false);
    searchPlaceholder = input<string>('Search…');
    mode = input<'over' | 'side'>('side');
    showTooltips = input<boolean>(false);
    bottomText = input<string>('');
    headerHeight = input<string>('60px');
    /** Shows a rail-toggle button that shrinks the menu to icons only. */
    collapsible = input<boolean>(false);
    /** Turns the title into a link (routerLink). */
    titleLink = input<string | null>(null);
    /** Search term driven by the application; feeds the internal search without emitting `searchChanged`. */
    searchTerm = input<string>('');
    /** Ellipsis on entry titles. */
    truncateItemTitle = input<boolean>(false);
    /** The floating menu button on mobile. Turn it off when a header already has one bound to `toggleSidenav()`. */
    showMobileToggle = input<boolean>(true);
    labels = input<TilesmithSidebarLabels>({});

    // Outputs
    menuItemClicked = output<TilesmithMenuItem>();
    searchChanged = output<string>();
    searchToggled = output<boolean>();
    collapsedChange = output<boolean>();
    /**
     * The highlighted item, whenever it changes: on navigation, or when a caller flips `active`.
     * `null` when nothing matches. Also fires for the initial state, so a caller can mirror it.
     */
    activeItemChange = output<TilesmithMenuItem | null>();

    // State
    readonly mergedLabels = computed(() => ({ ...DEFAULT_SIDEBAR_LABELS, ...this.labels() }));
    readonly railLabel = computed(() =>
        this.railCollapsed() ? this.mergedLabels().expandMenu : this.mergedLabels().collapseMenu,
    );
    isMobile = toSignal(
        this.breakpointObserver.observe('(max-width: 768px)').pipe(map((state) => state.matches)),
        { initialValue: false }
    );
    isSearchVisible = signal(false);
    searchValue = signal('');
    collapsed = signal(false);

    /** Current router URL as a signal, so active detection recomputes per navigation. */
    private readonly currentUrl = toSignal(
        this.router.events.pipe(
            filter((e) => e instanceof NavigationEnd),
            map(() => this.router.url),
            startWith(this.router.url)
        ),
        { initialValue: this.router.url }
    );

    /**
     * The highlighted item, by the same rules the rows themselves use
     * (`forceHighlight`, then `active`, then URL match) — read it instead of
     * re-deriving "which page am I on" in the caller.
     */
    readonly activeItem = computed<TilesmithMenuItem | null>(() =>
        findActiveMenuItem(this.menuItems(), this.currentUrl(), this.navState.bestMatch())
    );

    sidenavMode = computed(() => (this.isMobile() ? 'over' : this.mode()));
    /** Drawn over the page rather than beside it. */
    readonly isOver = computed(() => this.sidenavMode() === 'over');
    railCollapsed = computed(() => this.collapsed() && !this.isMobile());

    /** The drawer's open state; crossing the mobile breakpoint reseeds it. */
    readonly isSidenavOpen = linkedSignal(() => !this.isMobile());

    constructor() {
        this.navState.connect(this.menuItems, this.currentUrl);

        effect(() => this.searchValue.set(this.searchTerm()));

        effect(() => {
            this.host.nativeElement.style.setProperty('--ngx-tilesmith-sidebar-header-height', this.headerHeight());
        });

        effect(() => {
            this.activeItemChange.emit(this.activeItem());
        });

        // Opens the `defaultExpanded` groups and the group of the active page whenever the
        // menu changes (it may be fetched late) or the user navigates. A group the user
        // has toggled by hand is left alone, so one they closed stays closed.
        effect(() => {
            const items = this.menuItems();
            const url = this.currentUrl();
            untracked(() => this.openWantedGroups(items, url));
        });

        // An over-mode drawer covers the page; letting the page scroll behind it moves
        // content the user cannot see. Derived from the state, not set by the toggle:
        // the backdrop and Escape close it too.
        effect(() => this.lockBodyScroll(this.isMobile() && this.isSidenavOpen()));
        inject(DestroyRef).onDestroy(() => this.lockBodyScroll(false));

        // Focus follows an over-mode drawer in and out. Not on the first run: a page
        // that starts with it open keeps its own focus.
        let wasOpen: boolean | null = null;
        let returnTo: HTMLElement | null = null;
        effect(() => {
            const open = this.isOver() && this.isSidenavOpen();
            const drawer = this.drawer().nativeElement;
            if (open && wasOpen === false) {
                returnTo = this.document.activeElement as HTMLElement | null;
                afterNextRender(() => drawer.focus({ preventScroll: true }), { injector: this.injector });
            } else if (!open && wasOpen && drawer.contains(this.document.activeElement)) {
                returnTo?.focus({ preventScroll: true });
            }
            wasOpen = open;
        });
    }

    /** `body`'s own inline overflow, kept while this sidebar locks the scroll and put back on release; `null` when not locked. */
    private bodyOverflowBeforeLock: string | null = null;

    private lockBodyScroll(lock: boolean): void {
        const body = this.document.body;
        if (lock && this.bodyOverflowBeforeLock === null) {
            this.bodyOverflowBeforeLock = body.style.overflow;
            body.style.overflow = 'hidden';
        } else if (!lock && this.bodyOverflowBeforeLock !== null) {
            body.style.overflow = this.bodyOverflowBeforeLock;
            this.bodyOverflowBeforeLock = null;
        }
    }

    /** Opens the `defaultExpanded` groups and those holding the active page, except the ones the user has toggled by hand. */
    private openWantedGroups(items: TilesmithMenuItem[], routerUrl: string): void {
        // Until the first navigation ends `router.url` is still '/', so the browser URL
        // stands in ('' at the root, where links say '/'). After that the router's URL
        // is used, the one the highlight follows.
        const url = this.router.navigated ? routerUrl : this.location.path(true) || '/';
        for (const group of [...defaultExpandedMenuGroups(items), ...activeMenuGroups(items, url)]) {
            const id = this.navState.keyOf(group);
            if (!this.navState.hasBeenToggled(id)) this.navState.expand(id);
        }
    }

    /** Whether the sidebar highlights this item — the same test the rows run. */
    isItemActive(item: TilesmithMenuItem): boolean {
        return this.navState.isActive(item);
    }

    ngOnInit(): void {
        this.openWantedGroups(this.menuItems(), this.currentUrl());
    }

    toggleSidenav(): void {
        this.isSidenavOpen.set(!this.isSidenavOpen());
    }

    /** Over the page, the drawer would hide what was just opened. */
    private closeSidenavOverPage(): void {
        if (this.isOver()) this.isSidenavOpen.set(false);
    }

    toggleCollapsed(): void {
        const next = !this.collapsed();
        this.collapsed.set(next);
        this.collapsedChange.emit(next);
        // The rail has no search field: closing it properly also clears the term,
        // which otherwise kept filtering the menu with nothing on screen to clear it.
        if (next && this.isSearchVisible()) {
            this.toggleSearch();
        }
    }

    onRailExpandRequested(item: TilesmithMenuItem): void {
        this.collapsed.set(false);
        this.collapsedChange.emit(false);
        this.navState.expand(this.navState.keyOf(item));
    }

    toggleSearch(): void {
        const next = !this.isSearchVisible();
        this.isSearchVisible.set(next);
        this.searchToggled.emit(next);

        if (!next) {
            this.searchValue.set('');
            this.searchChanged.emit('');
        } else {
            queueMicrotask(() => this.searchInput()?.nativeElement.focus());
        }
    }

    onSearchChange(value: string): void {
        this.searchValue.set(value);
        this.searchChanged.emit(value);
    }

    onItemActivated(item: TilesmithMenuItem): void {
        this.menuItemClicked.emit(item);
        this.closeSidenavOverPage();
    }

    goBack(): void {
        this.location.back();
    }
}
