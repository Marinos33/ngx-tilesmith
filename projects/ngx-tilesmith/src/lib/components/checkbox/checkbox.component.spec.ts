import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TilesmithCheckboxComponent } from './checkbox.component';

@Component({
    imports: [ReactiveFormsModule, TilesmithCheckboxComponent],
    template: '<ngx-tilesmith-checkbox [formControl]="control">Reminders</ngx-tilesmith-checkbox>',
})
class HostComponent {
    readonly control = new FormControl<boolean | null>(true);
}

describe('TilesmithCheckboxComponent', () => {
    it('is named by its text and toggled by it', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const box: HTMLInputElement = fixture.nativeElement.querySelector('input');
        expect(box.labels?.[0].textContent?.trim()).toBe('Reminders');
        expect(box.checked).toBeTrue();

        box.labels![0].click();
        expect(fixture.componentInstance.control.value).toBeFalse();
    });

    it('follows the form: value, disabled and touched', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const { control } = fixture.componentInstance;
        const box: HTMLInputElement = fixture.nativeElement.querySelector('input');
        control.setValue(null);
        control.disable();
        fixture.detectChanges();
        expect(box.checked).toBeFalse();
        expect(box.disabled).toBeTrue();

        box.dispatchEvent(new Event('blur'));
        expect(control.touched).toBeTrue();
    });

    it('links the box to its error', () => {
        const fixture = TestBed.createComponent(TilesmithCheckboxComponent);
        fixture.componentRef.setInput('error', 'Needed to continue.');
        fixture.detectChanges();
        const box: HTMLInputElement = fixture.nativeElement.querySelector('input');
        expect(box.getAttribute('aria-invalid')).toBe('true');
        expect(fixture.nativeElement.querySelector('#' + box.getAttribute('aria-describedby')).textContent).toBe('Needed to continue.');
    });

    it('shows a partial state, which a click replaces by a ticked box', () => {
        const fixture = TestBed.createComponent(TilesmithCheckboxComponent);
        fixture.componentRef.setInput('indeterminate', true);
        fixture.detectChanges();
        const box: HTMLInputElement = fixture.nativeElement.querySelector('input');
        expect(box.indeterminate).toBeTrue();
        box.click();
        expect(fixture.componentInstance.checked()).toBeTrue();
    });
});
