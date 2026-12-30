import { CdkTrapFocus } from '@angular/cdk/a11y';
import { OverlayModule } from '@angular/cdk/overlay';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    afterRenderEffect,
    computed,
    input,
    linkedSignal,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { PANEL_POSITIONS, relayListKeys } from '../../utils/list-panel';
import { TilesmithFormControl, provideFormControl } from '../../utils/form-control';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { DEFAULT_MULTI_SELECT_LABELS, TilesmithMultiSelectLabels } from './multi-select.model';

/** Shape the component reads by default; any object works via the `*Property` inputs. */
export interface TilesmithSelectOption<T = unknown> {
    id: string | number;
    name: string;
    value?: T;
}

let nextId = 0;

/**
 * A labelled multiple-choice field with an optional search, select-all and a clear button.
 * The trigger summarises the selection ("Marketing +3"). Built on CDK overlay and Angular Aria.
 * Controlled through `selectedIds` and `selectionChange`, or bound to `formControl` or `ngModel`.
 */
@Component({
    selector: 'ngx-tilesmith-multi-select',
    imports: [CdkTrapFocus, OverlayModule, Combobox, ComboboxPopup, ComboboxWidget, Listbox, Option, TilesmithFieldNoteComponent, TilesmithIconComponent],
    templateUrl: './multi-select.component.html',
    styleUrl: './multi-select.component.scss',
    providers: [provideFormControl(() => TilesmithMultiSelectComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithMultiSelectComponent<T = Record<string, unknown>> extends TilesmithFormControl<(string | number)[]> {
    private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
    private readonly listbox = viewChild<Listbox<string | number>>(Listbox);

    // Inputs
    readonly label = input.required<string>();
    readonly options = input.required<T[]>();
    readonly selectedIds = input<(string | number)[]>([]);
    readonly clearButtonTitle = input<string>('Clear');
    readonly displayProperty = input<string>('name');
    readonly valueProperty = input<string>('id');
    readonly trackByProperty = input<string>('id');
    readonly searchable = input<boolean>(false);
    readonly searchPlaceholder = input<string>('Search…');
    readonly clearable = input<boolean>(true);
    /** Shows the select-all / clear-all row at the top of the panel. */
    readonly showBulkActions = input<boolean>(true);
    /** Shown in the panel when a search matches nothing. */
    readonly emptyText = input<string>('No matching options');
    /** Shown in the field while nothing is selected. */
    readonly placeholder = input<string>('');
    readonly labels = input<TilesmithMultiSelectLabels>({});
    /** One line of help under the field. */
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. Marks the field as invalid as long as it is not empty. */
    readonly error = input<string>('');

    // Outputs
    readonly selectionChange = output<(string | number)[]>();
    /** The clear button was pressed, after `selectionChange` emitted `[]`. */
    readonly clear = output<Event>();

    // State
    readonly searchTerm = signal<string>('');
    readonly isOpen = signal(false);
    readonly positions = PANEL_POSITIONS;
    private readonly uid = nextId++;
    readonly labelId = `ngx-tilesmith-ms-label-${this.uid}`;
    readonly noteId = `ngx-tilesmith-ms-note-${this.uid}`;

    /** What is selected: `selectedIds`, or the value of the form control the field is bound to. */
    readonly selection = linkedSignal(() => this.selectedIds());

    readonly mergedLabels = computed(() => ({ ...DEFAULT_MULTI_SELECT_LABELS, ...this.labels() }));
    readonly selectedCountText = computed(() =>
        this.mergedLabels().selectedCount.replace('{count}', String(this.selection().length)),
    );

    readonly hasSelection = computed(() => this.selection().length > 0);

    readonly filteredOptions = computed(() => {
        const options = this.options();
        const term = this.searchTerm().toLowerCase().trim();

        if (!term || !this.searchable()) return options;

        const selected = new Set(this.selection());
        // `String()`: the display property is the caller's data and can be a number (a year, a code).
        const matches = options.filter((option) =>
            String(this.display(option) ?? '')
                .toLowerCase()
                .includes(term),
        );
        const matched = new Set(matches.map((option) => this.value(option)));

        // Selected options stay listed even when they don't match the term: the listbox drops values
        // that have no option, and the user must still be able to see and uncheck them.
        const pinned = options.filter((option) => selected.has(this.value(option)) && !matched.has(this.value(option)));

        return [...pinned, ...matches];
    });

    readonly isEmpty = computed(() => this.filteredOptions().length === 0);

    /** Values of everything currently listed — what select-all acts on. */
    private readonly visibleValues = computed(() => this.filteredOptions().map((option) => this.value(option)));

    /** The part of the selection the listbox can show; ids without an option are kept aside. */
    readonly listedSelection = computed(() => {
        const visible = new Set(this.visibleValues());
        return this.selection().filter((value) => visible.has(value));
    });

    readonly allVisibleSelected = computed(() => {
        const visible = this.visibleValues();
        if (visible.length === 0) return false;
        const selected = new Set(this.selection());
        return visible.every((value) => selected.has(value));
    });

    /** First selected label, used by the trigger; the rest become a "+N" count. */
    readonly firstSelectedLabel = computed(() => {
        const selected = new Set(this.selection());
        const match = this.options().find((option) => selected.has(this.value(option)));
        return match ? this.display(match) : '';
    });

    readonly extraSelectedCount = computed(() => Math.max(0, this.selection().length - 1));

    /** Every selected label, joined — the trigger's `title`, so the full list stays reachable on hover. */
    readonly selectionTitle = computed(() => {
        const selected = new Set(this.selection());
        return this.options()
            .filter((option) => selected.has(this.value(option)))
            .map((option) => this.display(option))
            .join(', ');
    });

    constructor() {
        super();
        // DOM focus stays on the search field, so the browser does not scroll to the active option.
        afterRenderEffect(() => {
            const listbox = this.listbox();
            if (listbox?.activeDescendant()) listbox.scrollActiveItemIntoView();
        });
    }

    onListChange(values: (string | number)[], listbox: Listbox<string | number>): void {
        const listed = this.listedSelection();
        if (values.length === listed.length && values.every((value) => listed.includes(value))) return;

        const next = new Set(values);
        const shown = new Set(listed);
        const unlisted = this.selection().filter((value) => !shown.has(value));
        const ordered = this.visibleValues().filter((value) => next.has(value));

        // Controlled: the tick only moves once the caller writes `selectedIds` back.
        listbox.value.set(listed);
        this.select([...unlisted, ...ordered]);
    }

    writeValue(value: (string | number)[] | null): void {
        this.selection.set(value ?? []);
    }

    /** In a form the field keeps the value itself; otherwise it waits for the caller to write `selectedIds` back. */
    private select(ids: (string | number)[]): void {
        if (this.inForm()) {
            this.selection.set(ids);
            this.notifyChange(ids);
        }
        this.selectionChange.emit(ids);
    }

    onClear(event: Event): void {
        event.stopPropagation();
        this.select([]);
        this.clear.emit(event);
    }

    setOpen(open: boolean): void {
        this.isOpen.set(open);
        this.searchTerm.set('');
        if (!open) this.notifyTouched();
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

    onSearchKeydown(event: KeyboardEvent, listbox: Listbox<string | number>): void {
        relayListKeys(event, listbox);
    }

    clearSearch(): void {
        this.searchTerm.set('');
        this.searchInput()?.nativeElement.focus();
    }

    toggleSelectAllVisible(event: Event): void {
        event.stopPropagation();
        const visible = this.visibleValues();

        if (this.allVisibleSelected()) {
            const drop = new Set(visible);
            this.select(this.selection().filter((value) => !drop.has(value)));
            return;
        }
        this.select([...new Set([...this.selection(), ...visible])]);
    }

    /** Falls back to the option's value: options selected by another key may have no `id`. */
    trackByFn = (_index: number, item: T): string | number =>
        ((item as Record<string, unknown>)[this.trackByProperty()] as string | number | undefined) ?? this.value(item);

    value(option: T): string | number {
        return (option as Record<string, unknown>)[this.valueProperty()] as string | number;
    }

    display(option: T): string {
        return (option as Record<string, unknown>)[this.displayProperty()] as string;
    }
}
