import { TilesmithSortChangeEvent } from './grid.model';

/** Compares texts as the language does: accents and case come second, and "item 10" follows "item 9". */
export function textCollator(locale: string): Intl.Collator {
    return new Intl.Collator(locale, { numeric: true });
}

/** Numbers, dates and numeric texts compare as numbers, so that '10' comes after '9'. `null` stands for no value. */
function sortValue(row: unknown, columnDef: string): unknown {
    const value = (row as Record<string, unknown>)[columnDef];
    const read = value instanceof Date ? value.getTime() : value;
    if (typeof read === 'string' && read.trim() !== '' && !Number.isNaN(Number(read))) return Number(read);
    return read === undefined || Number.isNaN(read) ? null : read;
}

/** No value first, then numbers, then the rest: one rank per kind keeps the order the same whatever the rows start from. */
function rank(value: unknown): number {
    if (value === null) return 0;
    return typeof value === 'number' ? 1 : 2;
}

function compare(a: unknown, b: unknown, collator: Intl.Collator): number {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    if (typeof a === 'number' && typeof b === 'number') return a < b ? -1 : a > b ? 1 : 0;
    return collator.compare(String(a), String(b));
}

/** Sorts a page by the row's own `columnDef` property. A column without one keeps the caller's order. Internal. */
export function sortRows<T>(rows: T[], sort: TilesmithSortChangeEvent | null, collator: Intl.Collator): T[] {
    if (!sort?.active || !sort.direction) return rows;
    const sign = sort.direction === 'asc' ? 1 : -1;
    return rows
        .map((row) => ({ row, value: sortValue(row, sort.active) }))
        .sort((a, b) => sign * compare(a.value, b.value, collator))
        .map(({ row }) => row);
}
