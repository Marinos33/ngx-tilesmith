import { Listbox } from '@angular/aria/listbox';
import { ConnectedPosition } from '@angular/cdk/overlay';

/** Below the field when there is room, otherwise above it, with the same gap. */
export const PANEL_POSITIONS: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

/** Search-field keys that act on the option list; every other key edits the text. */
const LIST_KEYS = ['ArrowDown', 'ArrowUp', 'Enter'];

/** Focus stays in the search field, so its arrows and Enter are replayed on the listbox. */
export function relayListKeys<V>(event: KeyboardEvent, listbox: Listbox<V>): void {
    if (!LIST_KEYS.includes(event.key) || event.isComposing) return;
    event.preventDefault();
    const { key, shiftKey, repeat } = event;
    listbox.element.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, repeat }));
}
