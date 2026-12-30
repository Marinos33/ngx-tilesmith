import { CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { OverlayModule } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, LOCALE_ID, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { PANEL_POSITIONS } from '../../utils/list-panel';
import { TilesmithFormControl, provideFormControl } from '../../utils/form-control';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithMenuComponent } from '../menu/menu.component';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';
import { TilesmithCalendarComponent } from './calendar.component';
import {
    DEFAULT_DATE_RANGE_LABELS,
    TilesmithDateRangeChangeEvent,
    TilesmithDateRangeLabels,
    TilesmithDateRangePreset,
} from './date-range.model';
import { validDate, compareDays, formatDate, parseDate } from './date-utils';

let nextId = 0;

/**
 * A start/end date filter field, typed or picked in a calendar, with optional quick ranges (`presets`).
 * Controlled: it renders `startDate` / `endDate`, or the form value, and emits the next range through `rangeChange`.
 * It only remembers the last range it emitted until the inputs or the form value change again.
 */
@Component({
    selector: 'ngx-tilesmith-date-range',
    imports: [
        CdkMenuItem,
        CdkMenuTrigger,
        CdkTrapFocus,
        OverlayModule,
        TilesmithCalendarComponent,
        TilesmithFieldNoteComponent,
        TilesmithIconComponent,
        TilesmithMenuComponent,
        TilesmithTooltipDirective,
    ],
    templateUrl: './date-range.component.html',
    styleUrl: './date-range.component.scss',
    providers: [provideFormControl(() => TilesmithDateRangeComponent)],
    host: { '(focusout)': 'onFocusOut($event)' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithDateRangeComponent extends TilesmithFormControl<TilesmithDateRangeChangeEvent> {
    readonly label = input<string>('Date range');
    readonly startDate = input<Date | null, Date | null | undefined>(null, { transform: validDate });
    readonly endDate = input<Date | null, Date | null | undefined>(null, { transform: validDate });
    readonly startPlaceholder = input<string>('Start date');
    readonly endPlaceholder = input<string>('End date');
    readonly clearTooltip = input<string>('Clear dates');
    /** Earliest selectable date; also blocks out-of-range typing and shortens the quick ranges. */
    readonly minDate = input<Date | null, Date | null | undefined>(null, { transform: validDate });
    readonly maxDate = input<Date | null, Date | null | undefined>(null, { transform: validDate });
    /** One line of help under the field. */
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. Marks the field as invalid as long as it is not empty. */
    readonly error = input<string>('');
    /** Shows the clear button once either end is set. */
    readonly showClear = input<boolean>(true);
    /**
     * Quick ranges. Empty (the default) hides the menu entirely — pass
     * `TILESMITH_DEFAULT_DATE_PRESETS` for the usual set, or your own list.
     */
    readonly presets = input<TilesmithDateRangePreset[]>([]);
    readonly presetsTooltip = input<string>('Quick ranges');

    /** Order of day and month, names and first day of the week, e.g. `fr-FR`. The application's `LOCALE_ID` by default. */
    readonly locale = input<string>(inject(LOCALE_ID));
    readonly labels = input<TilesmithDateRangeLabels>({});

    /** Emitted whenever either end changes, including on clear and preset picks. */
    readonly rangeChange = output<TilesmithDateRangeChangeEvent>();

    readonly hasValue = computed(() => this.range().startDate !== null || this.range().endDate !== null);
    readonly hasPresets = computed(() => this.presets().length > 0);

    /**
     * Two changes can follow each other before the parent feeds the first one back through the
     * inputs: build each change from the last range emitted, not from the bound inputs, which
     * are still the previous range.
     */
    private readonly range = linkedSignal<TilesmithDateRangeChangeEvent>(() => ({
        startDate: this.startDate(),
        endDate: this.endDate(),
    }));
    readonly current = this.range.asReadonly();

    readonly isOpen = signal(false);
    readonly positions = PANEL_POSITIONS;
    private readonly uid = nextId++;
    readonly labelId = `ngx-tilesmith-dr-label-${this.uid}`;
    readonly noteId = `ngx-tilesmith-dr-note-${this.uid}`;
    readonly mergedLabels = computed(() => ({ ...DEFAULT_DATE_RANGE_LABELS, ...this.labels() }));

    /** What the two fields show: the range, until the user types something that is not a date. */
    readonly texts = linkedSignal(() => ({
        start: formatDate(this.range().startDate, this.locale()),
        end: formatDate(this.range().endDate, this.locale()),
    }));
    /** Why the text of each field was refused; empty when it was not. */
    readonly invalid = linkedSignal<TilesmithDateRangeChangeEvent, { start: string; end: string }>({
        source: this.range,
        computation: () => ({ start: '', end: '' }),
    });
    /** A date that was just refused is more urgent than the error given by the page. */
    readonly message = computed(() => this.invalid().start || this.invalid().end || this.error());

    /** A refused text stays in its field, marked, and nothing is emitted. */
    onTyped(field: 'start' | 'end', text: string): void {
        // Written first, so the field is rewritten even when the range does not change.
        this.texts.update((texts) => ({ ...texts, [field]: text }));
        this.invalid.update((invalid) => ({ ...invalid, [field]: '' }));

        const typed = text.trim();
        const date = parseDate(typed, this.locale());
        const { startDate, endDate } = this.range();
        const refusal = typed ? this.refusal(date, field === 'end' ? startDate : null) : '';

        if (refusal) {
            this.invalid.update((invalid) => ({ ...invalid, [field]: refusal }));
        } else if (field === 'end') {
            this.onEndChange(date);
        } else if (date && endDate && compareDays(date, endDate) > 0) {
            this.emitRange({ startDate: date, endDate: null });
        } else {
            this.onStartChange(date);
        }
    }

    /** Why a typed date cannot be used, or `''`. */
    private refusal(date: Date | null, notBefore: Date | null): string {
        const labels = this.mergedLabels();
        const min = this.minDate();
        const max = this.maxDate();
        const text = (day: Date): string => formatDate(day, this.locale());

        // A day over 12, so that the example shows which of the day and the month comes first.
        if (!date) return labels.invalidDate.replace('{example}', text(new Date(new Date().getFullYear(), 11, 31)));
        if (min && compareDays(date, min) < 0) return labels.dateTooEarly.replace('{date}', text(min));
        if (max && compareDays(date, max) > 0) return labels.dateTooLate.replace('{date}', text(max));
        return notBefore && compareDays(date, notBefore) < 0 ? labels.endBeforeStart : '';
    }

    /** The first day starts a new range, the second closes it and the calendar with it. */
    onPicked(date: Date): void {
        const { startDate, endDate } = this.range();
        if (!startDate || endDate || compareDays(date, startDate) < 0) {
            this.emitRange({ startDate: date, endDate: null });
            return;
        }
        this.onEndChange(date);
        this.isOpen.set(false);
    }

    /** Closes the calendar only: an Escape that bubbled on would also close a surrounding dialog. */
    onPanelEscape(event: Event): void {
        event.preventDefault();
        event.stopPropagation();
        this.isOpen.set(false);
    }

    onStartChange(date: Date | null): void {
        this.emitRange({ ...this.range(), startDate: date });
    }

    onEndChange(date: Date | null): void {
        this.emitRange({ ...this.range(), endDate: date });
    }

    clear(): void {
        this.emitRange({ startDate: null, endDate: null });
    }

    applyPreset(preset: TilesmithDateRangePreset): void {
        const range = this.presetRange(preset);
        if (range) this.emitRange(range);
    }

    /** The part of a quick range between `minDate` and `maxDate`, `null` when there is none. */
    protected presetRange(preset: TilesmithDateRangePreset): TilesmithDateRangeChangeEvent | null {
        const range = preset.range();
        const [start, end] = [validDate(range.startDate), validDate(range.endDate)];
        const [min, max] = [this.minDate(), this.maxDate()];
        if ((start && max && compareDays(start, max) > 0) || (end && min && compareDays(end, min) < 0)) return null;
        return {
            startDate: start && min && compareDays(start, min) < 0 ? min : start,
            endDate: end && max && compareDays(end, max) > 0 ? max : end,
        };
    }

    private emitRange(range: TilesmithDateRangeChangeEvent): void {
        this.range.set(range);
        this.notifyChange(range);
        this.rangeChange.emit(range);
    }

    writeValue(value: TilesmithDateRangeChangeEvent | null): void {
        this.range.set({ startDate: validDate(value?.startDate), endDate: validDate(value?.endDate) });
    }

    /** Touched once the focus is out of the field and its calendar, not when it goes from one date to the other. */
    protected onFocusOut(event: FocusEvent): void {
        const next = event.relatedTarget as Node | null;
        if (!next || !(event.currentTarget as HTMLElement).contains(next)) this.notifyTouched();
    }
}
