import { Injectable, Signal, computed, signal } from '@angular/core';
import { TilesmithMenuItem, bestMenuMatch, isMenuItemActive, menuItemKeys } from './menu-item.model';

let nextUid = 0;

/**
 * Tracks which groups are expanded for one `ngx-tilesmith-sidebar`. Provided per instance and shared by
 * every nested `ngx-tilesmith-menu-list`, so nothing is written back onto the caller's `TilesmithMenuItem[]`.
 */
@Injectable()
export class MenuNavState {
    /** Tells the DOM ids of two sidebars on the same page apart. */
    readonly uid = nextUid++;

    /** The whole menu and the URL it is matched against, set by the sidebar. */
    private readonly source = signal<{ items: Signal<TilesmithMenuItem[]>; url: Signal<string> } | null>(null);
    private readonly items = computed(() => this.source()?.items() ?? []);
    private readonly url = computed(() => this.source()?.url() ?? '');
    private readonly keys = computed(() => menuItemKeys(this.items()));
    /** See `bestMenuMatch()`. */
    readonly bestMatch = computed(() => bestMenuMatch(this.items(), this.url()));

    private readonly expandedIds = signal<ReadonlySet<string>>(new Set());
    /** Groups the user has opened or closed by hand: the sidebar leaves those alone when it opens groups on its own. */
    private readonly toggledIds = new Set<string>();

    connect(items: Signal<TilesmithMenuItem[]>, url: Signal<string>): void {
        this.source.set({ items, url });
    }

    keyOf(item: TilesmithMenuItem): string {
        return this.keys().get(item) ?? item.id ?? item.name;
    }

    isActive(item: TilesmithMenuItem): boolean {
        return isMenuItemActive(item, this.url(), this.bestMatch());
    }

    isExpanded(id: string): boolean {
        return this.expandedIds().has(id);
    }

    /** A user's own open or close of a group. */
    toggle(id: string): void {
        this.toggledIds.add(id);
        this.expandedIds.update((current) => {
            const next = new Set(current);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }

    hasBeenToggled(id: string): boolean {
        return this.toggledIds.has(id);
    }

    expand(id: string): void {
        this.expandedIds.update((current) => (current.has(id) ? current : new Set(current).add(id)));
    }
}
