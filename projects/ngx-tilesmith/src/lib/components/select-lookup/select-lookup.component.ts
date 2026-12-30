import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    TrackByFunction,
    afterRenderEffect,
    computed,
    forwardRef,
    input,
    linkedSignal,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { PANEL_POSITIONS, relayListKeys } from '../../utils/list-panel';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { DEFAULT_SELECT_LOOKUP_LABELS, TilesmithSelectLookupLabels } from './select-lookup.model';

let nextId = 0;

/**
 * A single-choice field over a host-provided list, usable as a form control (`ControlValueAccessor`), with
 * an optional in-panel search and a loading state. Built on CDK overlay and Angular Aria.
 */
@Component({
    selector: 'ngx-tilesmith-select-lookup',
    imports: [CdkTrapFocus, OverlayModule, Combobox, ComboboxPopup, ComboboxWidget, Listbox, Option, TilesmithFieldNoteComponent, TilesmithIconComponent],
    templateUrl: './select-lookup.component.html',
    styleUrl: './select-lookup.component.scss',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => TilesmithSelectLookupComponent),
            multi: true,
        },
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithSelectLookupComponent<T> implements ControlValueAccessor {
    private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
    private readonly listbox = viewChild<Listbox<unknown>>(Listbox);

    // Inputs
    readonly items = input<T[]>([]);
    readonly valueKey = input.required<keyof T | ((item: T) => unknown)>();
    readonly displayKey = input.required<keyof T | ((item: T) => string)>();
    readonly label = input<string>('');
    readonly initialValue = input<unknown>(null);
    readonly allowNone = input<boolean>(true);
    readonly disabledInput = input<boolean>(false);
    readonly required = input<boolean>(false);
    readonly noneLabel = input<string>('-- None --');
    readonly loading = input<boolean>(false);

    /** Shows a search field in the panel header and filters the list as you type. */
    readonly searchable = input<boolean>(false);
    readonly searchPlaceholder = input<string>('Search…');
    /** Shown in the panel when a search matches nothing. */
    readonly emptyText = input<string>('No matching options');
    /** Shows a clear button while a value is selected. Distinct from `allowNone`, which adds a list row. */
    readonly showClear = input<boolean>(false);
    readonly clearLabel = input<string>('Clear');
    readonly labels = input<TilesmithSelectLookupLabels>({});
    /** One line of help under the field. */
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. Marks the field as invalid as long as it is not empty. */
    readonly error = input<string>('');

    // Outputs
    readonly selectionChange = output<unknown>();
    readonly selectedItem = output<T | null>();
    /** The clear button was pressed; fires after `selectionChange(null)` and `selectedItem(null)`. */
    readonly clear = output<void>();

    // State
    /**
     * Seeded from `initialValue`, then written by the panel and `writeValue`. Not seeded in `ngOnInit`,
     * which samples the input once and misses a value that arrives after the first render.
     */
    readonly selectedValue = linkedSignal<unknown>(() => this.initialValue());
    readonly searchTerm = signal<string>('');
    readonly isOpen = signal(false);
    readonly positions = PANEL_POSITIONS;
    private readonly uid = nextId++;
    readonly labelId = `ngx-tilesmith-sl-label-${this.uid}`;
    readonly noteId = `ngx-tilesmith-sl-note-${this.uid}`;
    readonly mergedLabels = computed(() => ({ ...DEFAULT_SELECT_LOOKUP_LABELS, ...this.labels() }));

    /** Set through `setDisabledState` when driven by a form control. */
    private readonly internalDisabled = signal<boolean>(false);
    readonly isDisabled = computed(() => this.disabledInput() || this.internalDisabled());

    readonly filteredItems = computed(() => {
        const items = this.items();
        const term = this.searchTerm().toLowerCase().trim();

        if (!term || !this.searchable()) return items;

        const matches = items.filter((item) => this.display(item).toLowerCase().includes(term));

        // The selected item stays listed even when it doesn't match: the listbox
        // drops a value that has no option.
        const selected = this.selectedValue();
        if (selected === null || selected === undefined) return matches;
        if (matches.some((item) => this.value(item) === selected)) return matches;

        const current = items.find((item) => this.value(item) === selected);
        return current ? [current, ...matches] : matches;
    });

    readonly hasValue = computed(() => {
        const v = this.selectedValue();
        return v !== null && v !== undefined && v !== '';
    });

    readonly isEmpty = computed(() => this.filteredItems().length === 0 && !this.loading());

    /** The selected item's text, or `noneLabel` as a placeholder. Blank while the item is not in the list yet. */
    readonly triggerText = computed(() => {
        const selected = this.selectedValue();
        const match = this.items().find((item) => this.value(item) === selected);
        if (match) return this.display(match);
        return this.hasValue() ? '' : this.noneLabel();
    });

    /** What the listbox shows as selected: only values that have an option. */
    readonly listedSelection = computed<unknown[]>(() => {
        const selected = this.selectedValue() ?? null;
        const listed = this.filteredItems().some((item) => this.value(item) === selected);
        return listed || (selected === null && this.allowNone()) ? [selected] : [];
    });

    private onChange: (value: unknown) => void = () => {
        // Replaced by registerOnChange when used as a form control.
    };
    private onTouched: () => void = () => {
        // Replaced by registerOnTouched when used as a form control.
    };

    constructor() {
        // DOM focus stays on the search field, so the browser does not scroll to the active option.
        afterRenderEffect(() => {
            const listbox = this.listbox();
            if (listbox?.activeDescendant()) listbox.scrollActiveItemIntoView();
        });
    }

    // --- ControlValueAccessor ---------------------------------------------

    writeValue(value: unknown): void {
        if (value !== this.selectedValue()) {
            this.selectedValue.set(value);
        }
    }

    registerOnChange(fn: (value: unknown) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.internalDisabled.set(isDisabled);
    }

    // --- Item accessors ----------------------------------------------------

    value(item: T): unknown {
        const key = this.valueKey();
        return typeof key === 'function' ? key(item) : item[key];
    }

    display(item: T): string {
        const key = this.displayKey();
        return String((typeof key === 'function' ? key(item) : item[key]) ?? '');
    }

    // --- Interaction -------------------------------------------------------

    onSelectionChange(value: unknown): void {
        if (value === this.selectedValue()) return;

        this.selectedValue.set(value);
        this.onChange(value);
        this.onTouched();
        this.selectionChange.emit(value);

        const match =
            value === null || value === undefined
                ? null
                : (this.items().find((item) => this.value(item) === value) ?? null);

        this.selectedItem.emit(match);
    }

    onClear(event: Event): void {
        event.stopPropagation();
        this.onSelectionChange(null);
        this.clear.emit();
    }

    /** Picking the selected row again empties the listbox: that only closes the panel. */
    onListChange(values: unknown[]): void {
        if (values.length > 0) this.onSelectionChange(values[0]);
        this.setOpen(false);
    }

    setOpen(open: boolean): void {
        if (open === this.isOpen()) return;
        this.isOpen.set(open);
        this.searchTerm.set('');
        if (!open) this.onTouched();
    }

    /** Closes this panel only: an Escape that bubbled on would also close a surrounding dialog. */
    onPanelEscape(event: Event): void {
        event.preventDefault();
        event.stopPropagation();
        this.setOpen(false);
    }

    onSearchInput(event: Event): void {
        this.searchTerm.set((event.target as HTMLInputElement).value);
    }

    onSearchKeydown(event: KeyboardEvent, listbox: Listbox<unknown>): void {
        relayListKeys(event, listbox);
    }

    clearSearch(): void {
        this.searchTerm.set('');
        this.searchInput()?.nativeElement.focus();
    }

    trackByFn: TrackByFunction<T> = (_index: number, item: T) => this.value(item);
}
