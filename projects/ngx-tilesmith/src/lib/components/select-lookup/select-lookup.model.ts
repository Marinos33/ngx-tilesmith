/** Texts without an input of their own. Only give the ones you change. */
export interface TilesmithSelectLookupLabels {
    /** Accessible name of the button that empties the search field. */
    clearSearch?: string;
    /** Read out while `loading` is on. */
    loading?: string;
}

export const DEFAULT_SELECT_LOOKUP_LABELS: Required<TilesmithSelectLookupLabels> = {
    clearSearch: 'Clear search',
    loading: 'Loading…',
};
