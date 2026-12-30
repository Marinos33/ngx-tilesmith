import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TilesmithFormControl, provideFormControl } from '../../utils/form-control';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';

let nextId = 0;

/**
 * One yes or no: `<ngx-tilesmith-checkbox [(checked)]="agreed">I agree</ngx-tilesmith-checkbox>`.
 * A native checkbox, so it works with `formControl` and `ngModel` too.
 */
@Component({
    selector: 'ngx-tilesmith-checkbox',
    imports: [TilesmithFieldNoteComponent],
    templateUrl: './checkbox.component.html',
    styleUrl: './checkbox.component.scss',
    providers: [provideFormControl(() => TilesmithCheckboxComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithCheckboxComponent extends TilesmithFormControl<boolean> {
    readonly checked = model<boolean>(false);
    /** Neither ticked nor empty: some of what it stands for is. The next click ticks it. */
    readonly indeterminate = input<boolean>(false);
    /** Accessible name when there is no projected text. */
    readonly ariaLabel = input<string>('');
    /** One line of help under the text. */
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. */
    readonly error = input<string>('');

    protected readonly noteId = `ngx-tilesmith-cb-note-${nextId++}`;

    writeValue(value: boolean | null): void {
        this.checked.set(!!value);
    }

    protected onToggle(checked: boolean): void {
        this.checked.set(checked);
        this.notifyChange(checked);
    }

    protected onBlur(): void {
        this.notifyTouched();
    }
}
