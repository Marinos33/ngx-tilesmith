import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TilesmithTextFieldComponent } from './text-field.component';

describe('TilesmithTextFieldComponent', () => {
    function create(inputs: Record<string, unknown>): { fixture: ComponentFixture<TilesmithTextFieldComponent>; input: HTMLInputElement } {
        const fixture = TestBed.createComponent(TilesmithTextFieldComponent);
        for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return { fixture, input: fixture.nativeElement.querySelector('input, textarea') };
    }

    function type(input: HTMLInputElement, text: string): void {
        input.value = text;
        input.dispatchEvent(new Event('input'));
    }

    it('is named by its label', () => {
        const { input } = create({ label: 'Client' });
        expect(input.labels?.[0].textContent?.trim()).toBe('Client');
        expect(input.hasAttribute('aria-label')).toBeFalse();
    });

    it('falls back on ariaLabel, then on the placeholder', () => {
        expect(create({ ariaLabel: 'Search', placeholder: 'Type...' }).input.getAttribute('aria-label')).toBe('Search');
        expect(create({ placeholder: 'Type...' }).input.getAttribute('aria-label')).toBe('Type...');
    });

    it('emits what is typed', () => {
        const { fixture, input } = create({ label: 'Client' });
        type(input, 'Nakamura');
        expect(fixture.componentInstance.value()).toBe('Nakamura');
    });

    it('replaces the hint by the error, and links the field to it', () => {
        const { fixture, input } = create({ label: 'Email', hint: 'For invoices.' });
        const note = () => document.getElementById(input.getAttribute('aria-describedby')!)?.textContent;
        document.body.appendChild(fixture.nativeElement);
        expect(note()).toBe('For invoices.');
        expect(input.hasAttribute('aria-invalid')).toBeFalse();

        fixture.componentRef.setInput('error', 'Not an address.');
        fixture.detectChanges();
        expect(note()).toBe('Not an address.');
        expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('has no dangling description without hint or error', () => {
        expect(create({ label: 'Client' }).input.hasAttribute('aria-describedby')).toBeFalse();
    });

    it('is a text area when multiline', () => {
        const { input } = create({ label: 'Note', multiline: true, rows: 5, value: 'a\nb' });
        expect(input.tagName).toBe('TEXTAREA');
        expect((input as unknown as HTMLTextAreaElement).rows).toBe(5);
        expect(input.value).toBe('a\nb');
    });

    it('works as a form control', () => {
        @Component({
            imports: [ReactiveFormsModule, TilesmithTextFieldComponent],
            template: '<ngx-tilesmith-text-field label="Client" [formControl]="control" [required]="required()" />',
        })
        class HostComponent {
            readonly control = new FormControl<string | null>('Acme', Validators.required);
            readonly required = signal(true);
        }
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const { control } = fixture.componentInstance;
        const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
        expect(input.value).toBe('Acme');
        expect(input.required).toBeTrue();

        type(input, 'Globex');
        expect(control.value).toBe('Globex');
        expect(control.touched).toBeFalse();
        input.dispatchEvent(new Event('blur'));
        expect(control.touched).toBeTrue();

        control.reset();
        control.disable();
        fixture.detectChanges();
        expect(input.value).toBe('');
        expect(input.disabled).toBeTrue();
    });
});
