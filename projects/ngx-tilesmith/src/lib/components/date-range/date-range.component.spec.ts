import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TilesmithDateRangeChangeEvent } from './date-range.model';
import { TilesmithDateRangeComponent } from './date-range.component';

describe('TilesmithDateRangeComponent', () => {
    let fixture: ComponentFixture<TilesmithDateRangeComponent>;
    let component: TilesmithDateRangeComponent;
    let emitted: TilesmithDateRangeChangeEvent[];

    const bound = { start: new Date(2026, 11, 9), end: new Date(2026, 11, 10) };

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TilesmithDateRangeComponent] });
        fixture = TestBed.createComponent(TilesmithDateRangeComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('startDate', bound.start);
        fixture.componentRef.setInput('endDate', bound.end);
        fixture.detectChanges();
        emitted = [];
        component.rangeChange.subscribe((range) => emitted.push(range));
    });

    it('emits the new start with the bound end', () => {
        const start = new Date(2026, 11, 1);

        component.onStartChange(start);

        expect(emitted).toEqual([{ startDate: start, endDate: bound.end }]);
    });

    it('builds a second change from the first one when both fire before the inputs update', () => {
        const start = new Date(2026, 11, 1);

        component.onStartChange(start);
        component.onEndChange(null);

        expect(emitted).toEqual([
            { startDate: start, endDate: bound.end },
            { startDate: start, endDate: null },
        ]);
    });

    it('follows the inputs again once the parent feeds a new range', () => {
        component.onStartChange(new Date(2026, 11, 1));
        const next = { start: new Date(2026, 10, 1), end: new Date(2026, 10, 30) };
        fixture.componentRef.setInput('startDate', next.start);
        fixture.componentRef.setInput('endDate', next.end);
        fixture.detectChanges();
        emitted.length = 0;

        component.onEndChange(new Date(2026, 10, 15));

        expect(emitted).toEqual([{ startDate: next.start, endDate: new Date(2026, 10, 15) }]);
    });

    it('emits an empty range on clear and builds the next change from it', () => {
        component.clear();
        component.onStartChange(new Date(2026, 11, 1));

        expect(emitted).toEqual([
            { startDate: null, endDate: null },
            { startDate: new Date(2026, 11, 1), endDate: null },
        ]);
    });
});

describe('TilesmithDateRangeComponent fields and calendar', () => {
    let fixture: ComponentFixture<TilesmithDateRangeComponent>;
    let emitted: TilesmithDateRangeChangeEvent[];

    const host = (): HTMLElement => fixture.nativeElement;
    const field = (index: number): HTMLInputElement => host().querySelectorAll<HTMLInputElement>('.dr-input')[index];
    const panel = (): HTMLElement | null => host().querySelector('.dr-panel');
    const day = (name: string): HTMLElement => host().querySelector(`.cal-day[aria-label="${name}"]`)!;
    const title = (): string => host().querySelector('.cal-title')!.textContent!.trim();

    async function settle(): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }

    async function setup(inputs: Record<string, unknown> = {}): Promise<void> {
        TestBed.configureTestingModule({ imports: [TilesmithDateRangeComponent] });
        fixture = TestBed.createComponent(TilesmithDateRangeComponent);
        const all = { startDate: new Date(2026, 11, 9), endDate: new Date(2026, 11, 11), ...inputs };
        for (const [key, value] of Object.entries(all)) fixture.componentRef.setInput(key, value);
        emitted = [];
        fixture.componentInstance.rangeChange.subscribe((range) => emitted.push(range));
        document.body.appendChild(fixture.nativeElement);
        await settle();
    }

    async function type(index: number, text: string): Promise<void> {
        field(index).value = text;
        field(index).dispatchEvent(new Event('change'));
        await settle();
    }

    async function open(): Promise<void> {
        const toggle = host().querySelector<HTMLElement>('.dr-toggle')!;
        toggle.focus();
        toggle.click();
        await settle();
    }

    async function press(key: string, init: KeyboardEventInit = {}): Promise<void> {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
        await settle();
    }

    afterEach(() => fixture.destroy());

    it('writes and reads the dates in the order of the locale', async () => {
        await setup({ locale: 'fr-FR' });
        expect(field(0).value).toBe('09/12/2026');

        await type(0, '1.12.2026');

        expect(emitted).toEqual([{ startDate: new Date(2026, 11, 1), endDate: new Date(2026, 11, 11) }]);
        expect(field(0).value).toBe('01/12/2026');
    });

    it('marks a text that is not a date and emits nothing, until it is corrected', async () => {
        await setup();
        await type(1, 'soon');
        expect(emitted).toEqual([]);
        expect(field(1).getAttribute('aria-invalid')).toBe('true');

        await type(1, '12/20/2026');
        expect(emitted).toEqual([{ startDate: new Date(2026, 11, 9), endDate: new Date(2026, 11, 20) }]);
        expect(field(1).getAttribute('aria-invalid')).toBeNull();
    });

    it('refuses an end before the start, and a date out of bounds', async () => {
        await setup({ minDate: new Date(2026, 11, 5) });
        await type(1, '12/8/2026');
        await type(0, '12/4/2026');

        expect(emitted).toEqual([]);
        expect(field(1).getAttribute('aria-invalid')).toBe('true');
        expect(field(0).getAttribute('aria-invalid')).toBe('true');
    });

    it('shows under the field why a typed date is refused, before the error of the page', async () => {
        const note = (): string => host().querySelector('ngx-tilesmith-field-note')!.textContent!.trim();
        await setup({ minDate: new Date(2026, 11, 5), maxDate: new Date(2026, 11, 20), error: 'Required' });
        expect(note()).toBe('Required');

        const reasons: string[] = [];
        for (const text of ['soon', '12/8/2026', '12/4/2026', '12/21/2026']) {
            await type(1, text);
            reasons.push(note());
        }
        expect(reasons).toEqual([
            `Enter a date like 12/31/${new Date().getFullYear()}`,
            'The end date is before the start date',
            'Choose a date from 12/5/2026',
            'Choose a date up to 12/20/2026',
        ]);
        expect(field(1).getAttribute('aria-describedby')).toBe(host().querySelector('ngx-tilesmith-field-note [id], ngx-tilesmith-field-note[id]')!.id);
    });

    it('puts the focus back in the field after a clear', async () => {
        await setup();
        host().querySelector<HTMLElement>('.dr-clear')!.click();
        await settle();
        expect(document.activeElement).toBe(field(0));
    });

    it('drops the end when a later start is typed', async () => {
        await setup();
        await type(0, '12/20/2026');

        expect(emitted).toEqual([{ startDate: new Date(2026, 11, 20), endDate: null }]);
    });

    it('empties one end, and wipes a refused text on clear', async () => {
        await setup();
        await type(0, '');
        await type(1, 'soon');
        fixture.componentInstance.clear();
        await settle();

        expect(emitted).toEqual([
            { startDate: null, endDate: new Date(2026, 11, 11) },
            { startDate: null, endDate: null },
        ]);
        expect(field(1).value).toBe('');
    });

    it('opens on the start, picks a range in two clicks, then closes', async () => {
        await setup();
        await open();
        expect(title()).toBe('December 2026');
        expect(document.activeElement).toBe(day('Wednesday, December 9, 2026'));
        expect(host().querySelectorAll('[aria-selected="true"]').length).toBe(3);

        day('Monday, December 14, 2026').click();
        await settle();
        day('Friday, December 18, 2026').click();
        await settle();

        expect(emitted).toEqual([
            { startDate: new Date(2026, 11, 14), endDate: null },
            { startDate: new Date(2026, 11, 14), endDate: new Date(2026, 11, 18) },
        ]);
        expect(panel()).toBeNull();
        expect(document.activeElement).toBe(host().querySelector('.dr-toggle'));
    });

    it('starts again when the second day is before the first', async () => {
        await setup({ startDate: new Date(2026, 11, 14), endDate: null });
        await open();
        day('Thursday, December 10, 2026').click();
        await settle();

        expect(emitted).toEqual([{ startDate: new Date(2026, 11, 10), endDate: null }]);
        expect(panel()).not.toBeNull();
    });

    it('moves by day, week, month and year from the keyboard', async () => {
        await setup();
        await open();
        const steps: [string, KeyboardEventInit, string][] = [
            ['ArrowRight', {}, 'Thursday, December 10, 2026'],
            ['ArrowDown', {}, 'Thursday, December 17, 2026'],
            ['Home', {}, 'Sunday, December 13, 2026'],
            ['End', {}, 'Saturday, December 19, 2026'],
            ['PageDown', {}, 'Tuesday, January 19, 2027'],
            ['PageUp', { shiftKey: true }, 'Monday, January 19, 2026'],
        ];
        for (const [key, init, expected] of steps) {
            await press(key, init);
            expect(document.activeElement?.getAttribute('aria-label')).withContext(key).toBe(expected);
        }
        await press('Escape');
        expect(panel()).toBeNull();
    });

    it('does not pick or reach a day out of bounds', async () => {
        await setup({ minDate: new Date(2026, 11, 8), maxDate: new Date(2026, 11, 15) });
        await open();
        day('Monday, December 7, 2026').click();
        await press('PageDown');

        expect(emitted).toEqual([]);
        expect(document.activeElement).toBe(day('Tuesday, December 15, 2026'));
        expect(host().querySelector<HTMLButtonElement>('[aria-label="Next month"]')!.disabled).toBeTrue();
    });

    it('applies a preset from its menu', async () => {
        const range = { startDate: new Date(2026, 0, 1), endDate: new Date(2026, 0, 31) };
        await setup({ presets: [{ label: 'January', range: () => range }] });
        host().querySelector<HTMLElement>('.dr-presets-trigger')!.click();
        await settle();
        document.querySelector<HTMLElement>('.dr-preset-menu [role=menuitem]')!.click();
        await settle();

        expect(emitted).toEqual([range]);
    });
});

describe('TilesmithDateRangeComponent in a form', () => {
    @Component({
        imports: [ReactiveFormsModule, TilesmithDateRangeComponent],
        template: '<ngx-tilesmith-date-range [formControl]="control" />',
    })
    class HostComponent {
        readonly control = new FormControl<TilesmithDateRangeChangeEvent | null>({ startDate: new Date(2026, 0, 5), endDate: null });
    }

    it('reads and writes the control, and is touched once the focus is out', () => {
        const fixture = TestBed.createComponent(HostComponent);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
        const { control } = fixture.componentInstance;
        const [start, end] = Array.from(fixture.nativeElement.querySelectorAll('.dr-input') as HTMLInputElement[]);
        expect(start.value).toBe('1/5/2026');

        start.focus();
        end.focus();
        expect(control.touched).toBeFalse();
        end.value = '1/9/2026';
        end.dispatchEvent(new Event('input'));
        end.dispatchEvent(new Event('change'));
        end.blur();
        expect(control.value).toEqual({ startDate: new Date(2026, 0, 5), endDate: new Date(2026, 0, 9) });
        expect(control.touched).toBeTrue();

        control.reset();
        control.disable();
        fixture.detectChanges();
        expect(start.value).toBe('');
        expect(start.disabled).toBeTrue();
        fixture.nativeElement.remove();
    });
});

describe('TilesmithDateRangeComponent limits', () => {
    function create(inputs: Record<string, unknown>): { component: TilesmithDateRangeComponent; emitted: TilesmithDateRangeChangeEvent[] } {
        const fixture = TestBed.createComponent(TilesmithDateRangeComponent);
        for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        const emitted: TilesmithDateRangeChangeEvent[] = [];
        fixture.componentInstance.rangeChange.subscribe((range) => emitted.push(range));
        return { component: fixture.componentInstance, emitted };
    }
    const june = { minDate: new Date(2026, 5, 1), maxDate: new Date(2026, 5, 30) };
    const preset = (startDate: Date, endDate: Date) => ({ label: 'Range', range: () => ({ startDate, endDate }) });

    it('cuts a quick range to the dates allowed', () => {
        const { component, emitted } = create(june);
        component.applyPreset(preset(new Date(2026, 4, 20), new Date(2026, 5, 10)));
        expect(emitted).toEqual([{ startDate: june.minDate, endDate: new Date(2026, 5, 10) }]);
    });

    it('refuses a quick range wholly outside them', () => {
        const { component, emitted } = create(june);
        component.applyPreset(preset(new Date(2020, 0, 1), new Date(2020, 0, 2)));
        expect(emitted).toEqual([]);
    });

    it('takes an invalid date for no date', () => {
        const { component } = create({ startDate: new Date('nope'), minDate: new Date('nope') });
        expect(component.current().startDate).toBeNull();
        expect(component.texts().start).toBe('');
    });
});
