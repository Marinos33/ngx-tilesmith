/** Texts without an input of their own. Only give the ones you change. */
export interface TilesmithMultiSelectLabels {
    /** Accessible name of the button that empties the search field. */
    clearSearch?: string;
    selectAll?: string;
    /** Takes the place of `selectAll` once everything listed is picked. */
    clearAll?: string;
    /** Accessible count of the picked options, with `{count}` replaced. */
    selectedCount?: string;
}

export const DEFAULT_MULTI_SELECT_LABELS: Required<TilesmithMultiSelectLabels> = {
    clearSearch: 'Clear search',
    selectAll: 'Select all',
    clearAll: 'Clear all',
    selectedCount: '{count} selected',
};
