import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TilesmithRadioGroupComponent, TilesmithRadioOption } from './radio-group.component';

@Component({
    imports: [ReactiveFormsModule, TilesmithRadioGroupComponent],
    template: `
        <ngx-tilesmith-radio-group label="Delivery" [options]="options" [formControl]="control" />
        <ngx-tilesmith-radio-group label="Return" [options]="options" />
    `,
})
class HostComponent {
    readonly options: TilesmithRadioOption<number>[] = [
        { value: 0, label: 'Email' },
        { value: 1, label: 'Post', description: 'Two days' },
        { value: 2, label: 'Courier', disabled: true },
    ];
    readonly control = new FormControl<number | null>(0);
}

describe('TilesmithRadioGroupComponent', () => {
    function create() {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const groups = Array.from(fixture.nativeElement.querySelectorAll('[role=radiogroup]')) as HTMLElement[];
        const radios = (group: HTMLElement) => Array.from(group.querySelectorAll('input'));
        return { fixture, groups, radios, control: fixture.componentInstance.control };
    }

    it('is named by its label', () => {
        const { fixture, groups } = create();
        expect(fixture.nativeElement.querySelector('#' + groups[0].getAttribute('aria-labelledby')).textContent.trim()).toBe('Delivery');
    });

    it('checks the option of the form value, a falsy one included', () => {
        const { groups, radios } = create();
        expect(radios(groups[0]).map((radio) => radio.checked)).toEqual([true, false, false]);
    });

    it('writes the picked value to the form', () => {
        const { groups, radios, control } = create();
        radios(groups[0])[1].click();
        expect(control.value).toBe(1);
    });

    it('keeps two groups apart', () => {
        const { groups, radios } = create();
        radios(groups[1])[1].click();
        expect(radios(groups[0])[0].checked).toBeTrue();
    });

    it('disables one option, or all of them with the form', () => {
        const { fixture, groups, radios, control } = create();
        expect(radios(groups[0]).map((radio) => radio.disabled)).toEqual([false, false, true]);
        control.disable();
        fixture.detectChanges();
        expect(radios(groups[0]).every((radio) => radio.disabled)).toBeTrue();
    });
});
