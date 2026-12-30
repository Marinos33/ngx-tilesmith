export interface TilesmithFilterChoice {
    id: string | number;
    name: string;
}

/** Active selection per filter key. Every filter holds a list; empty means "no constraint". */
export type TilesmithFilterValues = Record<string, (string | number)[]>;

export interface TilesmithFilterChange {
    key: string;
    value: (string | number)[];
    /** The state after this change (the draft, or the active values for a chip removal). */
    values: TilesmithFilterValues;
}

/** Returns a patch merged into the state (e.g. `{ order: [] }`), or nothing. */
export type TilesmithFilterOnChange = (change: TilesmithFilterChange) => Partial<TilesmithFilterValues> | void;

export interface TilesmithFilterPanelLabels {
    filters: string;
    advancedFilters: string;
    displayedFilters: string;
    apply: string;
    cancel: string;
    reset: string;
    remove: string;
    /** Clear button of each field. */
    clear: string;
    /** Search placeholder of each field. */
    search: string;
    /** Shown when a field's search matches nothing. */
    noResults: string;
    /** Shown in a field that filters nothing. */
    any: string;
    clearSearch: string;
    selectAll: string;
    clearAll: string;
    /** Number of picks in a field, with `{count}` replaced. */
    selectedCount: string;
    /** Shown when a click outside the panel would have lost changes. */
    pendingChanges: string;
}

export const DEFAULT_FILTER_PANEL_LABELS: TilesmithFilterPanelLabels = {
    filters: 'Filters',
    advancedFilters: 'Advanced filters',
    displayedFilters: 'Displayed filters',
    apply: 'Apply',
    cancel: 'Cancel',
    reset: 'Reset',
    remove: 'Remove',
    clear: 'Clear',
    search: 'Search…',
    noResults: 'No matching options',
    any: 'All',
    clearSearch: 'Clear search',
    selectAll: 'Select all',
    clearAll: 'Clear all',
    selectedCount: '{count} selected',
    pendingChanges: 'Apply or cancel your changes first',
};
