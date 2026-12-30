import { TilesmithDateRangeLabels } from '../date-range/date-range.model';

export type TilesmithColumnType = 'text' | 'date' | 'number' | 'custom';
export type TilesmithColumnAlignment = 'left' | 'center' | 'right';

/**
 * Where a column goes when the grid shows cards instead of a table: `title` in bold, `subtitle` under it,
 * `end` on the right, `detail` as a "header: value" line, `hidden` nowhere.
 */
export type TilesmithColumnCardSlot = 'title' | 'subtitle' | 'end' | 'detail' | 'hidden';

export interface TilesmithColumnDefinition<T = unknown> {
    columnDef: string;
    header: string;
    cell: (element: T) => string;
    sortable?: boolean;
    type?: TilesmithColumnType;
    width?: string;
    align?: TilesmithColumnAlignment;
    /** Place in the card on mobile. By default the first column is the `title` and the others are `detail`. */
    card?: TilesmithColumnCardSlot;
}

export interface TilesmithActionDefinition<T = unknown> {
    id?: string;
    icon: string | ((element: T) => string);
    label: string | ((element: T) => string);
    action: (element: T) => void;
    /** `primary`, `accent`, `warn`, or any CSS colour. */
    color?: string | ((element: T) => string);
    showCondition?: (element: T) => boolean;
    /**
     * If true, this action will always be shown as a button, even when there are more than 4 actions.
     * Useful for primary actions that should always be easily accessible.
     * @default false
     */
    forceStandalone?: boolean;
    /** Greys the action out for this row: the button is disabled and `action` never runs. */
    disabled?: (element: T) => boolean;
    /** Why the action is disabled, shown as tooltip in place of the label (only read when `disabled` returns true). */
    disabledTooltip?: string | ((element: T) => string);
}

export interface TilesmithFilterOption {
    value: unknown;
    label: string;
}

export interface TilesmithPageChangeEvent {
    pageIndex: number;
    pageSize: number;
}

export interface TilesmithSortChangeEvent {
    active: string;
    direction: string;
}

/**
 * Configuration interface for all customizable labels in the grid component.
 * Use this to provide translations or custom text for the grid UI elements.
 */
export interface TilesmithGridLabels {
    /** Placeholder text for the search input field */
    searchPlaceholder?: string;
    /** Label of the filter dropdown */
    filterLabel?: string;
    /** Placeholder text for the search box inside the filter dropdown */
    filterSearchPlaceholder?: string;
    /** Text shown inside the filter dropdown when no option matches the search */
    filterNoResultsText?: string;
    /** Text of the filter dropdown while no option is selected */
    filterNoneText?: string;
    /** Tooltip for the refresh button */
    refreshTooltip?: string;
    /** Tooltip for the add button */
    addTooltip?: string;
    /** Tooltip for the delete/remove button */
    deleteTooltip?: string;
    /** Tooltip for the clear date range button */
    clearDateTooltip?: string;
    /** Tooltip for the more actions menu button */
    moreActionsTooltip?: string;
    /** Header text for the actions column */
    actionsColumnHeader?: string;
    /** Placeholder for start date input */
    startDatePlaceholder?: string;
    /** Placeholder for end date input */
    endDatePlaceholder?: string;
    /** Aria label for select all checkbox */
    selectAllAriaLabel?: string;
    /** Aria label for row selection checkbox */
    selectRowAriaLabel?: string;
    /** Title/tooltip for resize handle */
    resizeColumnTitle?: string;
    /** Accessible name of the scrollable table region, reachable by keyboard when the table is wider than its container */
    tableScrollRegionLabel?: string;
    /** Accessible name of a row's expand button when the grid has a detail row */
    toggleDetailsLabel?: string;
    /** Accessible name of the progress bar shown while `isLoading` */
    loadingLabel?: string;
    /** Label of the page size field, under the table */
    itemsPerPageLabel?: string;
    /** Rows shown out of all of them, with `{start}`, `{end}` and `{total}` replaced */
    rangeLabel?: string;
    firstPageLabel?: string;
    previousPageLabel?: string;
    nextPageLabel?: string;
    lastPageLabel?: string;
    /** Accessible name of the button that empties a search field */
    clearSearchLabel?: string;
    /** Tooltip of the button that restores the original columns */
    resetColumnsTooltip?: string;
    /** Announced after a column was moved from the keyboard, with `{column}`, `{position}` and `{total}` replaced */
    columnMovedText?: string;
    /** Announced after a column was resized from the keyboard, with `{column}` and `{width}` replaced */
    columnResizedText?: string;
    /** Accessible name of the button that shows the filters and the sort field on mobile */
    filtersToggleLabel?: string;
    /** Label of the sort field, shown on mobile where there are no column headers */
    sortLabel?: string;
    /** First choice of the sort field */
    sortNoneText?: string;
    /** Choices of the sort field, with `{column}` replaced */
    sortAscendingText?: string;
    sortDescendingText?: string;
    /** Texts of the date filter's calendar */
    dateRangeLabels?: TilesmithDateRangeLabels;
}

/** Default labels for the grid component */
export const DEFAULT_GRID_LABELS: Required<TilesmithGridLabels> = {
    searchPlaceholder: 'Search…',
    filterLabel: 'Filter',
    filterSearchPlaceholder: 'Search options…',
    filterNoResultsText: 'No matching options',
    filterNoneText: 'All',
    refreshTooltip: 'Refresh',
    addTooltip: 'Add',
    deleteTooltip: 'Delete',
    clearDateTooltip: 'Clear',
    moreActionsTooltip: 'More actions',
    actionsColumnHeader: 'Actions',
    startDatePlaceholder: 'Start date',
    endDatePlaceholder: 'End date',
    selectAllAriaLabel: 'Select all rows',
    selectRowAriaLabel: 'Select row',
    resizeColumnTitle: 'Resize column',
    tableScrollRegionLabel: 'Table, scrollable',
    toggleDetailsLabel: 'Toggle details',
    loadingLabel: 'Loading',
    itemsPerPageLabel: 'Items per page:',
    rangeLabel: '{start} – {end} of {total}',
    firstPageLabel: 'First page',
    previousPageLabel: 'Previous page',
    nextPageLabel: 'Next page',
    lastPageLabel: 'Last page',
    clearSearchLabel: 'Clear search',
    resetColumnsTooltip: 'Reset columns',
    columnMovedText: '{column}: position {position} of {total}',
    columnResizedText: '{column}: {width} pixels wide',
    filtersToggleLabel: 'Filters and sorting',
    sortLabel: 'Sort by',
    sortNoneText: 'Default order',
    sortAscendingText: '{column}, ascending',
    sortDescendingText: '{column}, descending',
    dateRangeLabels: {},
};
