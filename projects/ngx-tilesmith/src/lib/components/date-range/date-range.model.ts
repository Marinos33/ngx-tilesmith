import { addDays, startOfDay } from './date-utils';

export interface TilesmithDateRangeChangeEvent {
    startDate: Date | null;
    endDate: Date | null;
}

/**
 * A shortcut in the quick-ranges menu.
 *
 * `range` is a function, not a value: "last 7 days" computed once at definition
 * time would silently drift as the app stays open, so it is evaluated on click.
 */
export interface TilesmithDateRangePreset {
    label: string;
    range: () => TilesmithDateRangeChangeEvent;
}

/** Texts of the date range that are not inputs of their own. Month and day names come from the locale. */
export interface TilesmithDateRangeLabels {
    /** Accessible name of the button that opens the calendar, and of the calendar itself. */
    openCalendar?: string;
    previousMonth?: string;
    nextMonth?: string;
    previousYear?: string;
    nextYear?: string;
    /** Shown under the field when a typed text is not a date, with `{example}` replaced by a date in the expected format. */
    invalidDate?: string;
    /** Shown when a typed end date comes before the start date. */
    endBeforeStart?: string;
    /** Shown when a typed date is before `minDate`, with `{date}` replaced. */
    dateTooEarly?: string;
    /** Shown when a typed date is after `maxDate`, with `{date}` replaced. */
    dateTooLate?: string;
}

export const DEFAULT_DATE_RANGE_LABELS: Required<TilesmithDateRangeLabels> = {
    openCalendar: 'Choose dates',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    invalidDate: 'Enter a date like {example}',
    endBeforeStart: 'The end date is before the start date',
    dateTooEarly: 'Choose a date from {date}',
    dateTooLate: 'Choose a date up to {date}',
};

const daysAgo = (days: number): Date => addDays(new Date(), -days);

/**
 * The ranges most filters end up needing. Pass them to `presets`, or build your
 * own list — nothing here is applied unless you ask for it.
 */
export const TILESMITH_DEFAULT_DATE_PRESETS: TilesmithDateRangePreset[] = [
    { label: 'Today', range: () => ({ startDate: startOfDay(new Date()), endDate: startOfDay(new Date()) }) },
    { label: 'Last 7 days', range: () => ({ startDate: daysAgo(6), endDate: startOfDay(new Date()) }) },
    { label: 'Last 30 days', range: () => ({ startDate: daysAgo(29), endDate: startOfDay(new Date()) }) },
    {
        label: 'This month',
        range: () => {
            const now = new Date();
            return { startDate: startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)), endDate: startOfDay(now) };
        },
    },
    {
        label: 'Last month',
        range: () => {
            const now = new Date();
            return {
                startDate: startOfDay(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
                endDate: startOfDay(new Date(now.getFullYear(), now.getMonth(), 0)),
            };
        },
    },
];
