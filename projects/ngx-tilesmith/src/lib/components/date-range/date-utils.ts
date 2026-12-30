// Day arithmetic and locale-aware reading and writing of dates. Internal: not exported from the barrel.

export type DatePart = 'day' | 'month' | 'year';

/** `month` is zero-based, as in `Date`. Years below 100 are kept, which `new Date(y, m, d)` does not do. */
export function makeDate(year: number, month: number, day: number): Date {
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month, day);
    return date;
}

export function startOfDay(date: Date): Date {
    return makeDate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
    return makeDate(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Keeps the day of the month where it exists: 31 January plus one month is the end of February. */
export function addMonths(date: Date, months: number): Date {
    const lastDay = makeDate(date.getFullYear(), date.getMonth() + months + 1, 0);
    return makeDate(lastDay.getFullYear(), lastDay.getMonth(), Math.min(date.getDate(), lastDay.getDate()));
}

/** An invalid `Date` counts as no date: formatting one throws. */
export function validDate(date: Date | null | undefined): Date | null {
    return date && !Number.isNaN(date.getTime()) ? date : null;
}

/** Negative, zero or positive, by calendar day: the time of day does not count. */
export function compareDays(a: Date, b: Date): number {
    return startOfDay(a).getTime() - startOfDay(b).getTime();
}

export function isOutside(date: Date, min: Date | null, max: Date | null): boolean {
    return (min !== null && compareDays(date, min) < 0) || (max !== null && compareDays(date, max) > 0);
}

/** Same calendar and digits in every locale, so that what is written can be read back. */
export function dateFormat(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    return new Intl.DateTimeFormat(locale, { ...options, calendar: 'gregory', numberingSystem: 'latn' });
}

export function formatDate(date: Date | null, locale: string): string {
    return date ? dateFormat(locale, { day: 'numeric', month: 'numeric', year: 'numeric' }).format(date) : '';
}

function partOrder(locale: string): DatePart[] {
    return dateFormat(locale, { day: 'numeric', month: 'numeric', year: 'numeric' })
        .formatToParts(new Date(2000, 0, 1))
        .map((part) => part.type)
        .filter((type): type is DatePart => type === 'day' || type === 'month' || type === 'year');
}

/** Reads a date typed in the locale's own order, with any separator, or in ISO order. `null` when it is not a date. */
export function parseDate(text: string, locale: string): Date | null {
    const numbers = text.match(/\d+/g) ?? [];
    if (numbers.length !== 3) return null;

    const order: DatePart[] = numbers[0].length === 4 ? ['year', 'month', 'day'] : partOrder(locale);
    const read = (part: DatePart): string => numbers[order.indexOf(part)];
    const year = Number(read('year')) + (read('year').length <= 2 ? 2000 : 0);
    const month = Number(read('month')) - 1;
    const day = Number(read('day'));

    // 31/02 would silently become a day of March.
    const date = makeDate(year, month, day);
    return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day ? date : null;
}

/** Regions whose week starts on Sunday, for browsers without `getWeekInfo`. */
const SUNDAY_REGIONS = ['AU', 'BR', 'CA', 'CN', 'HK', 'IL', 'IN', 'JP', 'KR', 'MX', 'PH', 'TW', 'US', 'ZA'];

/** 0 for Sunday, as in `Date.getDay()`. */
export function firstDayOfWeek(locale: string): number {
    const info = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const firstDay = info.getWeekInfo?.().firstDay ?? info.weekInfo?.firstDay;
    if (firstDay !== undefined) return firstDay % 7;
    return SUNDAY_REGIONS.includes(info.maximize().region ?? '') ? 0 : 1;
}
