/**
 * A single entry in an `ngx-tilesmith-sidebar` navigation tree. The component never mutates it:
 * expand state lives inside the component.
 */
export interface TilesmithMenuItem {
    /** Stable identifier of the entry. By default, its name and those of the groups it is in: give one to a group whose name changes. */
    id?: string;
    name: string;
    /** Icon name: one the library draws, one you provide, or a Material Icons name. */
    icon?: string;
    link?: string;
    queryParams?: Record<string, string>;
    /** Highlights the entry on the pages under its `link` too ("/users/12" for "/users"), unless another entry is closer. */
    matchSubPages?: boolean;
    /** Runs instead of (or alongside) navigation when the item has no useful `link`. */
    action?: () => void;
    disabled?: boolean;
    /** Excluded from render and from the search filter entirely. */
    hide?: boolean;
    /** Small trailing indicator — a count or short label (e.g. `3`, `"New"`). */
    badge?: string | number;
    subItems?: TilesmithMenuItem[];
    /**
     * Marks this item as active without the router, when the caller owns navigation state. Left out, the
     * sidebar matches `link`/`queryParams` against the URL. Never written by the component: read the active
     * item through `activeItem()`, `(activeItemChange)` or `isItemActive(item)`.
     */
    active?: boolean;
    /** Overrides router-based active detection when set. Same job as `active`, kept for the callers already using it — it wins over `active` when both are present. */
    forceHighlight?: boolean | (() => boolean);
    /** Starts this group open, regardless of whether it contains the active route. */
    defaultExpanded?: boolean;
}

/** Decoded and without its trailing slash: the router encodes what a menu writes in clear ("/café"). */
function plainPath(path: string): string {
    let plain = path;
    try {
        plain = decodeURI(path);
    } catch {
        // Not a valid encoding: compared as it is.
    }
    return plain.length > 1 && plain.endsWith('/') ? plain.slice(0, -1) : plain;
}

/**
 * How precisely an item's `link` and `queryParams` point at the router URL, -1 when they do not. Query parameters
 * the item does not declare are ignored; the highest value in a menu is the page the user is on.
 */
export function menuLinkMatch(currentUrl: string, item: Pick<TilesmithMenuItem, 'link' | 'queryParams' | 'matchSubPages'>): number {
    if (!item.link) return -1;
    // `router.url` carries the fragment too; left in, it ends up in the path or in the last query value.
    const [currentPath, currentQuery = ''] = currentUrl.split('#')[0].split('?');
    const [current, link] = [plainPath(currentPath), plainPath(item.link)];
    const isSubPage = !!item.matchSubPages && current.startsWith(link === '/' ? link : `${link}/`);
    if (current !== link && !isSubPage) return -1;

    const params = new URLSearchParams(currentQuery);
    const expected = Object.entries(item.queryParams ?? {});
    if (!expected.every(([key, value]) => params.get(key) === String(value))) return -1;
    // The path first, then the number of parameters.
    return link.length * 1000 + expected.length;
}

/** The highest `menuLinkMatch()` of a menu, -1 when nothing in it points at the URL. */
export function bestMenuMatch(items: TilesmithMenuItem[], currentUrl: string): number {
    return items
        .filter((item) => !item.hide)
        .reduce((best, item) => Math.max(best, menuLinkMatch(currentUrl, item), bestMenuMatch(item.subItems ?? [], currentUrl)), -1);
}

/**
 * Caller-supplied flags win over the URL: `forceHighlight` first (legacy), then `active`, then router matching.
 * `best` is the `bestMenuMatch()` of the whole menu, so that "/orders" gives way to "/orders?state=open".
 */
export function isMenuItemActive(item: TilesmithMenuItem, currentUrl: string, best: number): boolean {
    if (item.forceHighlight !== undefined) {
        return typeof item.forceHighlight === 'function' ? item.forceHighlight() : item.forceHighlight;
    }
    if (item.active !== undefined) {
        return item.active;
    }
    const match = menuLinkMatch(currentUrl, item);
    return match >= 0 && match >= best;
}

/**
 * First active item in the tree, at any depth — depth-first, children before
 * their parent group, so a matching leaf is reported rather than the group
 * that holds it. `null` when nothing matches.
 */
export function findActiveMenuItem(items: TilesmithMenuItem[], currentUrl: string, best: number): TilesmithMenuItem | null {
    for (const item of items) {
        if (item.hide) continue;

        const activeChild = item.subItems?.length ? findActiveMenuItem(item.subItems, currentUrl, best) : null;
        if (activeChild) return activeChild;

        if (isMenuItemActive(item, currentUrl, best)) return item;
    }
    return null;
}

/** Every group that directly or transitively contains the active item — used to auto-open the right groups on load. */
export function activeMenuGroups(items: TilesmithMenuItem[], currentUrl: string): TilesmithMenuItem[] {
    const best = bestMenuMatch(items, currentUrl);
    const isInside = (item: TilesmithMenuItem): boolean =>
        !item.hide && (isMenuItemActive(item, currentUrl, best) || !!item.subItems?.some(isInside));
    return allMenuGroups(items).filter(isInside);
}

/** Every group with `defaultExpanded: true`, at any depth. */
export function defaultExpandedMenuGroups(items: TilesmithMenuItem[]): TilesmithMenuItem[] {
    return allMenuGroups(items).filter((item) => item.defaultExpanded);
}

function allMenuGroups(items: TilesmithMenuItem[]): TilesmithMenuItem[] {
    return items.flatMap((item) => (item.subItems?.length ? [item, ...allMenuGroups(item.subItems)] : []));
}

/** What tells each item apart: its `id`, or its name after those of the groups it is in, numbered when it comes back. */
export function menuItemKeys(items: TilesmithMenuItem[]): Map<TilesmithMenuItem, string> {
    const keys = new Map<TilesmithMenuItem, string>();
    const used = new Set<string>();
    const walk = (list: TilesmithMenuItem[], parent: string): void => {
        for (const item of list) {
            const name = item.id ?? parent + item.name;
            let key = name;
            for (let count = 2; used.has(key); count++) key = `${name}~${count}`;
            used.add(key);
            keys.set(item, key);
            walk(item.subItems ?? [], `${key}/`);
        }
    };
    walk(items, '');
    return keys;
}
