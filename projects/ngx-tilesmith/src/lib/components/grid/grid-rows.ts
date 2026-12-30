/**
 * What becomes of `kept` rows once `rows` replace the ones shown. With `id`, a row fetched again is swapped for its new
 * object; `keepMissing` also keeps the rows that are not shown any more. Internal.
 */
export function carryOver<T>(kept: T[], rows: T[], id?: (row: T) => unknown, keepMissing = false): T[] {
    if (kept.length === 0) return kept;
    const key = id ?? ((row: T): unknown => row);
    const shown = new Map(rows.map((row) => [key(row), row]));
    return kept.flatMap((row) => {
        const rowKey = key(row);
        if (shown.has(rowKey)) return [shown.get(rowKey) as T];
        return keepMissing ? [row] : [];
    });
}
