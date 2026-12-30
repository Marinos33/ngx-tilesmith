import { moveItemInArray } from '@angular/cdk/drag-drop';

// The drop lists are bound to the filtered views, so a drop reports indices that count
// visible items only. Applying them to the views dropped every item a search was hiding:
// these map a drop back onto the full list. Internal: not exported from the barrel.

/** Reorders the visible items of `full`; hidden items keep their slots. */
export function reorderVisible<T>(full: T[], view: T[], from: number, to: number): T[] {
    const reordered = [...view];
    moveItemInArray(reordered, from, to);
    return applyVisibleOrder(full, view, reordered);
}

/** Writes a new order of the visible items back into `full`; hidden items keep their slots. */
export function applyVisibleOrder<T>(full: T[], view: T[], reordered: T[]): T[] {
    const visible = new Set(view);
    let next = 0;
    return full.map((item) => (visible.has(item) ? reordered[next++] : item));
}

/** Inserts `item` before the visible item currently at `index`, or at the end when there is none. */
export function insertBeforeVisible<T>(full: T[], view: T[], item: T, index: number): T[] {
    const at = index < view.length ? full.indexOf(view[index]) : full.length;
    return [...full.slice(0, at), item, ...full.slice(at)];
}
