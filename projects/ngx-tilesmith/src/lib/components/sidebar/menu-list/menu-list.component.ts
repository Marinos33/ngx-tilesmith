import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TilesmithIconComponent } from '../../icon/icon.component';
import { TilesmithTooltipDirective } from '../../tooltip/tooltip.directive';
import { TilesmithMenuItem } from '../menu-item.model';
import { MenuNavState } from '../menu-nav-state.service';

/**
 * One level of an `ngx-tilesmith-sidebar` navigation tree. Renders itself again
 * for any `subItems`, so a menu can be nested to any depth.
 */
@Component({
    selector: 'ngx-tilesmith-menu-list',
    imports: [RouterModule, TilesmithIconComponent, TilesmithTooltipDirective],
    templateUrl: './menu-list.component.html',
    styleUrl: './menu-list.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithMenuListComponent {
    private readonly navState = inject(MenuNavState);

    items = input.required<TilesmithMenuItem[]>();
    depth = input<number>(0);
    railCollapsed = input<boolean>(false);
    searchTerm = input<string>('');
    showTooltips = input<boolean>(false);
    truncateItemTitle = input<boolean>(false);

    itemActivated = output<TilesmithMenuItem>();
    /** A group with children was clicked while the rail is collapsed — the shell should expand and open it. */
    railExpandRequested = output<TilesmithMenuItem>();

    visibleItems = computed(() => this.items().filter((item) => this.isVisible(item)));

    /** True when any row at this level carries an icon — the others then render an empty
     *  icon slot so every label in the level starts at the same x, instead of a ragged edge. */
    readonly listHasIcons = computed(() => this.visibleItems().some((item) => !!item.icon));

    /** Same idea for the trailing chevron: plain links reserve its width so badges line up
     *  in one column with the badges of the group rows around them. */
    readonly listHasGroups = computed(() => this.visibleItems().some((item) => this.hasChildren(item)));

    idOf(item: TilesmithMenuItem): string {
        return this.navState.keyOf(item);
    }

    /** DOM id of a group's panel: no spaces (`aria-controls` is a space-separated list), and distinct per sidebar. */
    groupDomId(item: TilesmithMenuItem): string {
        return `ngx-tilesmith-group-${this.navState.uid}-${this.idOf(item).replace(/\s+/g, '-')}`;
    }

    /** The rail hides the texts that name the row otherwise. */
    railLabel(item: TilesmithMenuItem): string | null {
        if (!this.railCollapsed()) return null;
        return item.badge !== undefined ? `${item.name}, ${item.badge}` : item.name;
    }

    hasChildren(item: TilesmithMenuItem): boolean {
        return !!item.subItems?.length;
    }

    /** While searching, every group still on screen is open: its visible children are the matches. */
    isExpanded(item: TilesmithMenuItem): boolean {
        if (this.searchTerm().trim() && this.hasChildren(item)) return true;
        return this.navState.isExpanded(this.idOf(item));
    }

    isActive(item: TilesmithMenuItem): boolean {
        return this.navState.isActive(item);
    }

    /** A group matched by its own name lists all its children, not only those that match too — it used to render open and empty. */
    childSearchTerm(item: TilesmithMenuItem): string {
        const term = this.searchTerm().trim().toLowerCase();
        return term && item.name.toLowerCase().includes(term) ? '' : this.searchTerm();
    }

    private isVisible(item: TilesmithMenuItem): boolean {
        if (item.hide) return false;

        const term = this.searchTerm().trim().toLowerCase();
        if (!term) return true;

        if (item.name.toLowerCase().includes(term)) return true;
        return !!item.subItems?.some((child) => this.isVisible(child));
    }

    trackByFn(_index: number, item: TilesmithMenuItem): string {
        return this.idOf(item);
    }

    onGroupToggle(item: TilesmithMenuItem): void {
        if (item.disabled) return;

        if (this.railCollapsed()) {
            this.railExpandRequested.emit(item);
            return;
        }
        this.navState.toggle(this.idOf(item));
    }

    /** A row without a link is a button, which Enter and Space press; a link only needs the click it gets from Enter. */
    onRowKeydown(item: TilesmithMenuItem, event: Event): void {
        if (item.link) return;
        event.preventDefault();
        this.onActivate(item, event);
    }

    onActivate(item: TilesmithMenuItem, event: Event): void {
        if (item.disabled) {
            event.preventDefault();
            return;
        }
        if (item.action) {
            if (!item.link) event.preventDefault();
            item.action();
        }
        this.itemActivated.emit(item);
    }
}
