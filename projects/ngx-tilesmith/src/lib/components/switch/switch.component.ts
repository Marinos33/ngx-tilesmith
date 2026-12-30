import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TilesmithFormControl, provideFormControl } from '../../utils/form-control';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';

let nextId = 0;

/**
 * A setting that applies at once: `<ngx-tilesmith-switch [(checked)]="dark">Dark theme</ngx-tilesmith-switch>`.
 * For a choice confirmed later by a button, use `ngx-tilesmith-checkbox`. Works with `formControl` and `ngModel`.
 */
@Component({
    selector: 'ngx-tilesmith-switch',
    imports: [TilesmithFieldNoteComponent],
    templateUrl: './switch.component.html',
    styleUrl: './switch.component.scss',
    providers: [provideFormControl(() => TilesmithSwitchComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithSwitchComponent extends TilesmithFormControl<boolean> {
    readonly checked = model<boolean>(false);
    /** Accessible name when there is no projected text. */
    readonly ariaLabel = input<string>('');
    /** One line of help under the text. */
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. */
    readonly error = input<string>('');

    protected readonly noteId = `ngx-tilesmith-sw-note-${nextId++}`;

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
