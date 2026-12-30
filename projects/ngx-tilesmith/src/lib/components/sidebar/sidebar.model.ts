/** Accessible names of the buttons. Only give the ones you change. */
export interface TilesmithSidebarLabels {
    back?: string;
    showSearch?: string;
    hideSearch?: string;
    clearSearch?: string;
    /** The rail button, on a wide screen. */
    expandMenu?: string;
    collapseMenu?: string;
    /** The floating button, on a phone. */
    openMenu?: string;
    closeMenu?: string;
}

export const DEFAULT_SIDEBAR_LABELS: Required<TilesmithSidebarLabels> = {
    back: 'Go back',
    showSearch: 'Show search',
    hideSearch: 'Hide search',
    clearSearch: 'Clear search',
    expandMenu: 'Expand menu',
    collapseMenu: 'Collapse menu',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
};
