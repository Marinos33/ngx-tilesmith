export interface TilesmithTransferItem {
    id: string | number;
    name: string;
    disabled?: boolean;
    [key: string]: unknown; // Allow additional properties
}

export interface TilesmithTransferBoxLabels {
    sourceLabel?: string;
    targetLabel?: string;
    addAllLabel?: string;
    removeAllLabel?: string;
    addSelectedLabel?: string;
    removeSelectedLabel?: string;
    moveUpLabel?: string;
    moveDownLabel?: string;
    noAvailableItems?: string;
    noSelectedItems?: string;
    searchPlaceholder?: string;
    /** Count templates: `{count}`, `{selected}` and `{total}` are replaced. */
    itemCountLabel?: string;
    itemsCountLabel?: string;
    selectedCountLabel?: string;
    clearSearchLabel?: string;
}
