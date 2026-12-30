import { ChangeDetectionStrategy, Component, ElementRef, computed, input, model, viewChild } from '@angular/core';
import { TilesmithFormControl, provideFormControl } from '../../utils/form-control';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';
import { TilesmithIconComponent } from '../icon/icon.component';

export type TilesmithTextFieldType = 'text' | 'email' | 'password' | 'number' | 'search' | 'tel' | 'url';

let nextId = 0;

/**
 * A labelled text field, or a text area with `multiline`, with a hint and an error message. Works with
 * `[(value)]`, `formControl` and `ngModel`. The value is always a string, also with `type="number"`.
 */
@Component({
    selector: 'ngx-tilesmith-text-field',
    imports: [TilesmithFieldNoteComponent, TilesmithIconComponent],
    templateUrl: './text-field.component.html',
    styleUrl: './text-field.component.scss',
    providers: [provideFormControl(() => TilesmithTextFieldComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithTextFieldComponent extends TilesmithFormControl<string> {
    private readonly control = viewChild.required<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('control');

    readonly value = model<string>('');
    readonly label = input<string>('');
    /** Accessible name when there is no visible `label`. */
    readonly ariaLabel = input<string>('');
    readonly type = input<TilesmithTextFieldType>('text');
    readonly placeholder = input<string>('');
    /** One line of help under the field. */
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. Marks the field as invalid as long as it is not empty. */
    readonly error = input<string>('');
    readonly required = input<boolean>(false);
    readonly readonly = input<boolean>(false);
    /** Icon at the start of the field. */
    readonly icon = input<string>('');
    readonly multiline = input<boolean>(false);
    /** Lines shown by a `multiline` field, which can be stretched further. */
    readonly rows = input<number>(3);
    readonly maxLength = input<number | null>(null);
    /** The native attribute, e.g. `email` or `current-password`. */
    readonly autocomplete = input<string>('off');

    private readonly uid = nextId++;
    protected readonly controlId = `ngx-tilesmith-tf-${this.uid}`;
    protected readonly noteId = `ngx-tilesmith-tf-note-${this.uid}`;
    protected readonly describedBy = computed(() => (this.hint() || this.error() ? this.noteId : null));

    writeValue(value: string | null): void {
        this.value.set(value === null || value === undefined ? '' : String(value));
    }

    focus(): void {
        this.control().nativeElement.focus();
    }

    protected onInput(value: string): void {
        this.value.set(value);
        this.notifyChange(value);
    }

    protected onBlur(): void {
        this.notifyTouched();
    }
}
