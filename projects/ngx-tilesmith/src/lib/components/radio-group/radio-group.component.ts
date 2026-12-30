import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TilesmithFormControl, provideFormControl } from '../../utils/form-control';
import { TilesmithFieldNoteComponent } from '../field-note/field-note.component';

export interface TilesmithRadioOption<T = unknown> {
    value: T;
    label: string;
    /** A second, quieter line. */
    description?: string;
    disabled?: boolean;
}

let nextId = 0;

/**
 * One choice among a few, all of them visible. Past six or so, `ngx-tilesmith-select-lookup` takes less room.
 * Native radio buttons, usable with `[(value)]`, `formControl` and `ngModel`.
 */
@Component({
    selector: 'ngx-tilesmith-radio-group',
    imports: [TilesmithFieldNoteComponent],
    templateUrl: './radio-group.component.html',
    styleUrl: './radio-group.component.scss',
    providers: [provideFormControl(() => TilesmithRadioGroupComponent)],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithRadioGroupComponent<T = unknown> extends TilesmithFormControl<T | null> {
    readonly value = model<T | null>(null);
    readonly options = input.required<TilesmithRadioOption<T>[]>();
    readonly label = input.required<string>();
    readonly layout = input<'column' | 'row'>('column');
    readonly required = input<boolean>(false);
    readonly hint = input<string>('');
    /** What is wrong, in place of the hint. */
    readonly error = input<string>('');

    protected readonly name = `ngx-tilesmith-rg-${nextId++}`;
    protected readonly labelId = `${this.name}-label`;
    protected readonly noteId = `${this.name}-note`;

    writeValue(value: T | null): void {
        this.value.set(value ?? null);
    }

    protected pick(option: TilesmithRadioOption<T>): void {
        this.value.set(option.value);
        this.notifyChange(option.value);
    }

    protected onBlur(): void {
        this.notifyTouched();
    }
}
