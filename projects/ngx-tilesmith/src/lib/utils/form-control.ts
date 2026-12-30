import { Directive, Provider, Type, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Makes a component usable with `formControl`, `formControlName` and `ngModel`. */
export function provideFormControl(component: () => Type<unknown>): Provider {
    return { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(component), multi: true };
}

/** What every form field of the library shares: the disabled state and the link to an Angular form. */
@Directive()
export abstract class TilesmithFormControl<T> implements ControlValueAccessor {
    readonly disabled = input<boolean>(false);

    private readonly disabledByForm = signal(false);
    readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());

    private readonly connected = signal(false);
    /** Bound to an Angular form, which then holds the value. */
    protected readonly inForm = this.connected.asReadonly();

    private onChange: ((value: T) => void) | undefined;
    private onTouched: (() => void) | undefined;

    abstract writeValue(value: T | null): void;

    registerOnChange(fn: (value: T) => void): void {
        this.onChange = fn;
        this.connected.set(true);
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabledByForm.set(isDisabled);
    }

    protected notifyChange(value: T): void {
        this.onChange?.(value);
    }

    protected notifyTouched(): void {
        this.onTouched?.();
    }
}
