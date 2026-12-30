import { NgOptimizedImage, NgTemplateOutlet } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    DOCUMENT,
    effect,
    ElementRef,
    inject,
    Injector,
    input,
    OnInit,
    output,
    Renderer2,
    signal,
    TemplateRef,
    untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { map } from 'rxjs';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithMenuComponent } from '../menu/menu.component';
import { TilesmithPatternComponent } from '../pattern/pattern.component';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';

export interface TilesmithLanguage {
    code: string;
    name: string;
}

export interface TilesmithNavItem {
    icon: string;
    label: string;
    route: string;
    tooltip?: string;
    /** Small trailing indicator — a count or short label (e.g. `3`, `"New"`). */
    badge?: string | number;
}

export interface TilesmithQuickNavItem {
    icon: string;
    label: string;
    route: string;
}

export interface TilesmithThemeChangeEvent {
    isDark: boolean;
}

export interface TilesmithLanguageChangeEvent {
    language: TilesmithLanguage;
}

export interface TilesmithHeaderConfig {
    logoSrc?: string;
    logoAlt?: string;
    logoHeight?: number;
    logoWidth?: number;
    logoRoute?: string;
    title?: string;
    showHomeButton?: boolean;
    homeRoute?: string;
    showSettingsButton?: boolean;
    settingsRoute?: string;
    showThemeToggle?: boolean;
    showLanguageSelector?: boolean;
    showQuickNav?: boolean;
    /** A band of tiles (`ngx-tilesmith-pattern`) before the icons. Not shown on mobile, where the title needs the room. */
    showPattern?: boolean;
    /** Trailing logout button. Emits `logout` — the app owns the actual sign-out. */
    showLogoutButton?: boolean;
}

const DEFAULT_CONFIG: TilesmithHeaderConfig = {
    logoSrc: '',
    logoAlt: 'Logo',
    logoHeight: 32,
    logoWidth: 32,
    logoRoute: '/',
    title: '',
    showHomeButton: true,
    homeRoute: '/home',
    showSettingsButton: true,
    settingsRoute: '/settings',
    showThemeToggle: true,
    showLanguageSelector: true,
    showQuickNav: false,
    showPattern: false,
    showLogoutButton: false,
};

const DEFAULT_LANGUAGES: TilesmithLanguage[] = [
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'nl', name: 'Nederlands' },
];

/**
 * The top app bar: logo, title, sidebar toggle, home/settings, theme and language switches, and nav items
 * that collapse into a dropdown on mobile. Hover and active backgrounds derive from the bar's text
 * colour (`color-mix`), so the bar reads correctly on a light or a dark bar.
 */
@Component({
    selector: 'ngx-tilesmith-header',
    imports: [
        CdkMenuItem,
        CdkMenuTrigger,
        NgOptimizedImage,
        NgTemplateOutlet,
        RouterLink,
        RouterLinkActive,
        TilesmithIconComponent,
        TilesmithMenuComponent,
        TilesmithPatternComponent,
        TilesmithTooltipDirective,
    ],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithHeaderComponent implements OnInit {
    private readonly injector = inject(Injector);
    private readonly renderer = inject(Renderer2);
    private readonly document = inject(DOCUMENT);
    private readonly host = inject(ElementRef<HTMLElement>);
    private readonly breakpointObserver = inject(BreakpointObserver);

    // Inputs
    readonly config = input<TilesmithHeaderConfig>({});
    readonly languages = input<TilesmithLanguage[]>(DEFAULT_LANGUAGES);
    readonly quickNavItems = input<TilesmithQuickNavItem[]>([]);
    readonly navItems = input<TilesmithNavItem[]>([]);
    readonly initialDarkTheme = input<boolean | undefined>(undefined);
    readonly initialLanguageCode = input<string>('en');
    readonly leftContentTemplate = input<TemplateRef<unknown> | null>(null);
    readonly rightContentTemplate = input<TemplateRef<unknown> | null>(null);
    readonly themeStorageKey = input<string>('ngx-tilesmith-header-theme');
    readonly languageStorageKey = input<string>('ngx-tilesmith-header-language');
    readonly persistPreferences = input<boolean>(true);
    readonly headerHeight = input<string>('60px');
    readonly tooltips = input<{
        quickNav?: string;
        home?: string;
        settings?: string;
        switchToLight?: string;
        switchToDark?: string;
        language?: string;
        toggleSidebar?: string;
        logout?: string;
    }>({});
    readonly sidebarOpened = input<boolean>(false);

    // Outputs
    readonly themeChange = output<TilesmithThemeChangeEvent>();
    /** A language was picked, or the one saved by an earlier visit was restored in place of `initialLanguageCode`. */
    readonly languageChange = output<TilesmithLanguageChangeEvent>();
    readonly logoClick = output<void>();
    readonly toggleSidebar = output<void>();
    /** Logout button pressed. The header does no sign-out itself. */
    readonly logout = output<void>();

    // State
    readonly isDarkTheme = signal(false);
    readonly currentLanguage = signal<TilesmithLanguage>({ code: 'en', name: 'English' });
    readonly isMobile = toSignal(
        this.breakpointObserver.observe('(max-width: 768px)').pipe(map((state) => state.matches)),
        { initialValue: false }
    );

    readonly mergedConfig = computed(() => ({ ...DEFAULT_CONFIG, ...this.config() }));

    readonly mergedTooltips = computed(() => ({
        quickNav: this.tooltips().quickNav ?? 'Quick Navigation',
        home: this.tooltips().home ?? 'Home',
        settings: this.tooltips().settings ?? 'Settings',
        switchToLight: this.tooltips().switchToLight ?? 'Switch to Light Mode',
        switchToDark: this.tooltips().switchToDark ?? 'Switch to Dark Mode',
        language: this.tooltips().language ?? 'Change Language',
        toggleSidebar: this.tooltips().toggleSidebar ?? 'Toggle Sidebar',
        logout: this.tooltips().logout ?? 'Logout',
    }));

    /** Starts with the code on screen, so that voice control finds the button by what it shows. */
    readonly languageLabel = computed(() => `${this.currentLanguage().code.toLocaleUpperCase()}, ${this.mergedTooltips().language}`);

    readonly themeTooltip = computed(() =>
        this.isDarkTheme() ? this.mergedTooltips().switchToLight : this.mergedTooltips().switchToDark
    );

    /** Nav items shown as loose toolbar icons — on mobile they move into the quick-nav dropdown instead. */
    readonly inlineNavItems = computed(() => (this.isMobile() ? [] : this.navItems()));

    readonly showHome = computed(() => !!this.mergedConfig().showHomeButton && !this.isMobile());
    readonly showSettings = computed(() => !!this.mergedConfig().showSettingsButton && !this.isMobile());

    readonly showPattern = computed(() => !!this.mergedConfig().showPattern && !this.isMobile());
    /** Two rows fill the bar. A height that is not in pixels falls back on the default bar's tiles. */
    readonly patternTileSize = computed(() => (this.headerHeight().endsWith('px') ? parseFloat(this.headerHeight()) / 2 : 30));

    /** Dropdown content: the quick-nav items when enabled, plus what the mobile breakpoint takes off the bar to leave room for the title. */
    readonly quickNavEntries = computed<TilesmithNavItem[]>(() => [
        ...(this.mergedConfig().showQuickNav ? this.quickNavItems() : []),
        ...(this.isMobile() ? this.mobileEntries() : []),
    ]);

    private readonly mobileEntries = computed<TilesmithNavItem[]>(() => {
        const { showHomeButton, homeRoute, showSettingsButton, settingsRoute } = this.mergedConfig();
        const { home, settings } = this.mergedTooltips();
        return [
            ...(showHomeButton ? [{ icon: 'home', label: home, route: homeRoute ?? '/' }] : []),
            ...this.navItems(),
            ...(showSettingsButton ? [{ icon: 'settings', label: settings, route: settingsRoute ?? '/' }] : []),
        ];
    });

    readonly showQuickNavButton = computed(() => this.quickNavEntries().length > 0);

    /** False until a language of the list has been selected: the list may be fetched late. */
    private languageResolved = false;

    constructor() {
        effect(() => {
            this.host.nativeElement.style.setProperty('--ngx-tilesmith-header-height', this.headerHeight());
        });

        effect(() => {
            this.languages();
            untracked(() => {
                if (!this.languageResolved) this.initializeLanguage();
            });
        });
    }

    ngOnInit(): void {
        this.initializeTheme();
        this.initializeLanguage();
    }

    private initializeTheme(): void {
        const savedTheme = this.readPreference(this.themeStorageKey());
        const initialDarkTheme = this.initialDarkTheme();

        if (savedTheme !== null) {
            this.isDarkTheme.set(savedTheme === 'true');
        } else if (initialDarkTheme !== undefined) {
            this.isDarkTheme.set(initialDarkTheme);
        } else {
            // Not there when the page is rendered on a server.
            const query = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');
            this.isDarkTheme.set(query?.matches ?? false);
        }
        this.applyTheme();
    }

    private initializeLanguage(): void {
        const savedLanguageCode = this.readPreference(this.languageStorageKey());
        const availableLanguages = this.languages();

        let selectedLanguage = savedLanguageCode
            ? availableLanguages.find((lang) => lang.code === savedLanguageCode)
            : undefined;
        selectedLanguage ??= availableLanguages.find((lang) => lang.code === this.initialLanguageCode());
        selectedLanguage ??= availableLanguages[0];

        if (selectedLanguage) {
            this.currentLanguage.set(selectedLanguage);
            this.languageResolved = true;
        }
        if (selectedLanguage && selectedLanguage.code === savedLanguageCode && savedLanguageCode !== this.initialLanguageCode()) {
            // The application asked for another one: tell it, once it is done rendering.
            const language = selectedLanguage;
            afterNextRender(() => this.languageChange.emit({ language }), { injector: this.injector });
        }
    }

    private applyTheme(): void {
        if (this.isDarkTheme()) {
            this.renderer.addClass(this.document.documentElement, 'dark-theme');
        } else {
            this.renderer.removeClass(this.document.documentElement, 'dark-theme');
        }
    }

    toggleTheme(): void {
        this.isDarkTheme.set(!this.isDarkTheme());
        this.applyTheme();
        this.savePreference(this.themeStorageKey(), this.isDarkTheme().toString());
        this.themeChange.emit({ isDark: this.isDarkTheme() });
    }

    changeLanguage(languageCode: string): void {
        const selectedLang = this.languages().find((lang) => lang.code === languageCode);
        if (!selectedLang) return;

        this.currentLanguage.set(selectedLang);
        this.languageResolved = true;
        this.savePreference(this.languageStorageKey(), languageCode);
        this.languageChange.emit({ language: selectedLang });
    }

    // Storage throws when the browser blocks site data or the quota is full: a
    // preference that cannot be read or saved must not take the header down.
    private readPreference(key: string): string | null {
        if (!this.persistPreferences()) return null;
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    private savePreference(key: string, value: string): void {
        if (!this.persistPreferences()) return;
        try {
            localStorage.setItem(key, value);
        } catch {
            // Not persisted; the switch itself still applies.
        }
    }

    onLogoClick(): void {
        this.logoClick.emit();
    }

    onToggleSidebarClick(): void {
        this.toggleSidebar.emit();
    }

    onLogoutClick(): void {
        this.logout.emit();
    }

    isExternalLink(route: string): boolean {
        return /^([a-z][a-z\d+.-]*:|\/\/)/i.test(route);
    }

    /** The icon itself is `aria-hidden` (it's decorative), so the badge count/label has to be
     *  folded into the button's own accessible name instead — otherwise it's invisible to
     *  assistive tech even though it's visible on screen. */
    navItemAriaLabel(item: TilesmithNavItem): string {
        return item.badge !== undefined ? `${item.label}, ${item.badge}` : item.label;
    }
}
