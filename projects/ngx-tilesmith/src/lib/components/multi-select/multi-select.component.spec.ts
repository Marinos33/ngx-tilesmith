import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TilesmithMultiSelectComponent } from './multi-select.component';

const YEARS = [
    { id: 1, name: 2024 },
    { id: 2, name: 2025 },
];

describe('TilesmithMultiSelectComponent', () => {
    let fixture: ComponentFixture<TilesmithMultiSelectComponent>;
    let component: TilesmithMultiSelectComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TilesmithMultiSelectComponent] });
        fixture = TestBed.createComponent(TilesmithMultiSelectComponent<Record<string, unknown>>);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('label', 'Year');
        fixture.componentRef.setInput('options', YEARS);
        fixture.componentRef.setInput('selectedIds', []);
        fixture.componentRef.setInput('searchable', true);
        fixture.detectChanges();
    });

    it('searches options whose display value is not a string', () => {
        component.searchTerm.set('25');

        expect(component.filteredOptions()).toEqual([YEARS[1]]);
    });
});

describe('TilesmithMultiSelectComponent defaults', () => {
    function create(inputs: Record<string, unknown>): ComponentFixture<TilesmithMultiSelectComponent> {
        TestBed.configureTestingModule({ imports: [TilesmithMultiSelectComponent] });
        const fixture = TestBed.createComponent(TilesmithMultiSelectComponent<Record<string, unknown>>);
        for (const [key, value] of Object.entries({ label: 'L', selectedIds: [], ...inputs })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    it('names the clear button in words, not with a translation key', () => {
        const el: HTMLElement = create({ options: YEARS, selectedIds: [1] }).nativeElement;
        expect(el.querySelector('.ms-clear')?.getAttribute('aria-label')).toBe('Clear');
    });

    it('tracks options without an id by their value', () => {
        const options = [{ code: 'a', name: 'A' }, { code: 'b', name: 'B' }];
        const component = create({ options, valueProperty: 'code' }).componentInstance;
        expect(options.map((o, i) => component.trackByFn(i, o))).toEqual(['a', 'b']);
    });
});

describe('TilesmithMultiSelectComponent panel', () => {
    const FRUITS = [
        { id: 1, name: 'Apple' },
        { id: 2, name: 'Banana' },
        { id: 3, name: 'Cherry' },
    ];
    let fixture: ComponentFixture<TilesmithMultiSelectComponent>;
    let emitted: (string | number)[][];
    /** Plays the caller: writes each emitted selection back, as `selectedIds` is controlled. */
    let writeBack: boolean;

    const host = (): HTMLElement => fixture.nativeElement;
    const trigger = (): HTMLElement => host().querySelector('.ms-trigger')!;
    const panel = (): HTMLElement | null => document.querySelector('.ms-panel');
    const search = (): HTMLInputElement => document.querySelector('.ms-search-input')!;
    const options = (): HTMLElement[] => Array.from(document.querySelectorAll('.ms-panel [role=option]'));
    const ticked = (): string[] =>
        options()
            .filter((option) => option.getAttribute('aria-selected') === 'true')
            .map((option) => option.textContent!.trim());

    async function settle(): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }

    async function press(target: Element, key: string): Promise<KeyboardEvent> {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
        target.dispatchEvent(event);
        await settle();
        return event;
    }

    async function type(term: string): Promise<void> {
        search().value = term;
        search().dispatchEvent(new Event('input', { bubbles: true }));
        await settle();
    }

    async function create(inputs: Record<string, unknown> = {}): Promise<void> {
        fixture = TestBed.createComponent(TilesmithMultiSelectComponent<Record<string, unknown>>);
        const all = { label: 'Fruit', options: FRUITS, selectedIds: [], ...inputs };
        for (const [key, value] of Object.entries(all)) fixture.componentRef.setInput(key, value);
        fixture.componentInstance.selectionChange.subscribe((ids) => {
            emitted.push(ids);
            if (writeBack) fixture.componentRef.setInput('selectedIds', ids);
        });
        document.body.appendChild(host());
        await settle();
    }

    async function open(inputs: Record<string, unknown> = {}): Promise<void> {
        await create(inputs);
        trigger().focus();
        trigger().click();
        await settle();
    }

    beforeEach(() => {
        emitted = [];
        writeBack = true;
    });

    it('exposes the trigger as a combobox named by the label', async () => {
        await create();
        expect(trigger().getAttribute('role')).toBe('combobox');
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect(host().querySelector('#' + trigger().getAttribute('aria-labelledby'))?.textContent).toBe('Fruit');
    });

    it('opens on click, focuses the search field and closes on a click outside', async () => {
        await open({ searchable: true });
        expect(trigger().getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).toBe(search());

        document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
        await settle();
        expect(panel()).toBeNull();
    });

    it('focuses the list when there is no search field', async () => {
        await open();
        expect(document.activeElement?.getAttribute('role')).toBe('listbox');
    });

    it('opens from the keyboard', async () => {
        await create();
        await press(trigger(), 'ArrowDown');
        expect(panel()).not.toBeNull();
    });

    it('emits the full next selection in option order', async () => {
        await open({ selectedIds: [3] });
        options()[0].click();
        await settle();
        expect(emitted).toEqual([[1, 3]]);
        expect(ticked()).toEqual(['Apple', 'Cherry']);
    });

    it('keeps the tick unchanged when the caller does not write the selection back', async () => {
        writeBack = false;
        await open();
        options()[0].click();
        await settle();
        expect(emitted).toEqual([[1]]);
        expect(ticked()).toEqual([]);
    });

    it('moves and toggles from the search field without leaving it', async () => {
        await open({ searchable: true });
        await press(search(), 'ArrowDown');
        await press(search(), 'Enter');
        expect(emitted).toEqual([[2]]);
        expect(document.activeElement).toBe(search());
        expect(search().getAttribute('aria-activedescendant')).toBe(options()[1].id);
    });

    it('leaves the space bar to the search text', async () => {
        await open({ searchable: true });
        expect((await press(search(), ' ')).defaultPrevented).toBeFalse();
        expect(emitted).toEqual([]);
    });

    it('filters without touching the selection and keeps selected options listed', async () => {
        await open({ searchable: true, selectedIds: [1] });
        await type('ban');
        expect(options().map((option) => option.textContent!.trim())).toEqual(['Apple', 'Banana']);
        expect(emitted).toEqual([]);
    });

    it('says so when nothing matches, and resets the search on reopening', async () => {
        await open({ searchable: true });
        await type('zzz');
        expect(panel()!.querySelector('.ms-empty')?.textContent).toBe('No matching options');

        await press(search(), 'Escape');
        trigger().click();
        await settle();
        expect(search().value).toBe('');
        expect(options().length).toBe(3);
    });

    it('selects everything listed, then clears it', async () => {
        await open({ searchable: true, selectedIds: [1] });
        await type('ban');
        const bulk = panel()!.querySelector<HTMLButtonElement>('.ms-bulk-action')!;
        bulk.click();
        await settle();
        bulk.click();
        await settle();
        expect(emitted).toEqual([[1, 2], []]);
    });

    it('keeps selected ids whose option is not loaded', async () => {
        await open({ options: [], selectedIds: [2, 99] });
        fixture.componentRef.setInput('options', FRUITS);
        await settle();
        expect(emitted).toEqual([]);

        options()[0].click();
        await settle();
        expect(emitted).toEqual([[99, 1, 2]]);
    });

    it('closes on Escape, keeps the event to itself and gives focus back', async () => {
        await open({ searchable: true });
        const outside = jasmine.createSpy('outside');
        document.body.addEventListener('keydown', outside);
        await press(search(), 'Escape');
        document.body.removeEventListener('keydown', outside);

        expect(panel()).toBeNull();
        expect(outside).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(trigger());
    });

    it('passes a variable set on the element down to the panel', async () => {
        await create();
        host().style.setProperty('--ngx-tilesmith-surface', 'rgb(1, 2, 3)');
        trigger().click();
        await settle();
        expect(getComputedStyle(panel()!).backgroundColor).toBe('rgb(1, 2, 3)');
    });
});

describe('TilesmithMultiSelectComponent in a form', () => {
    @Component({
        imports: [ReactiveFormsModule, TilesmithMultiSelectComponent],
        template: '<ngx-tilesmith-multi-select label="Year" [options]="options" [formControl]="control" />',
    })
    class HostComponent {
        readonly options = YEARS;
        readonly control = new FormControl<(string | number)[] | null>([1]);
    }

    function create() {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const { control } = fixture.componentInstance;
        return { fixture, control, host: fixture.nativeElement as HTMLElement };
    }

    it('shows the value of the control, and empties it with the clear button', () => {
        const { fixture, control, host } = create();
        expect(host.querySelector('.ms-trigger')?.textContent).toContain('2024');

        host.querySelector<HTMLElement>('.ms-clear')!.click();
        fixture.detectChanges();
        expect(control.value).toEqual([]);
        expect(host.querySelector('.ms-clear')).toBeNull();
    });

    it('accepts a reset and follows the disabled state', () => {
        const { fixture, control, host } = create();
        control.reset();
        control.disable();
        fixture.detectChanges();
        expect(host.querySelector('.ms-trigger')?.textContent).not.toContain('2024');
        expect(host.querySelector('.ms-trigger')?.getAttribute('aria-disabled')).toBe('true');
    });

    it('holds each new selection itself', async () => {
        const { fixture, control, host } = create();
        document.body.appendChild(host);
        host.querySelector<HTMLElement>('.ms-trigger')!.click();
        await fixture.whenStable();
        document.querySelectorAll<HTMLElement>('.ms-panel [role=option]')[1].click();
        await fixture.whenStable();
        expect(control.value).toEqual([1, 2]);
        expect(host.querySelector('.ms-trigger')?.textContent).toContain('+1');
    });
});

describe('TilesmithMultiSelectComponent texts', () => {
    it('takes a placeholder, and links the field to its error', () => {
        const fixture = TestBed.createComponent(TilesmithMultiSelectComponent<Record<string, unknown>>);
        for (const [key, value] of Object.entries({ label: 'Year', options: YEARS, placeholder: 'All years', error: 'Pick a year.' })) {
            fixture.componentRef.setInput(key, value);
        }
        fixture.detectChanges();
        const trigger: HTMLElement = fixture.nativeElement.querySelector('.ms-trigger');
        expect(trigger.textContent).toContain('All years');
        expect(trigger.getAttribute('aria-invalid')).toBe('true');
        expect(fixture.nativeElement.querySelector('#' + trigger.getAttribute('aria-describedby')).textContent).toBe('Pick a year.');
    });
});

describe('TilesmithMultiSelectComponent clear button', () => {
    it('reports an empty selection, then the press', () => {
        const fixture = TestBed.createComponent(TilesmithMultiSelectComponent<Record<string, unknown>>);
        for (const [key, value] of Object.entries({ label: 'Year', options: YEARS, selectedIds: [1] })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        const events: unknown[] = [];
        fixture.componentInstance.selectionChange.subscribe((ids) => events.push(ids));
        fixture.componentInstance.clear.subscribe(() => events.push('clear'));

        fixture.nativeElement.querySelector('.ms-clear').click();

        expect(events).toEqual([[], 'clear']);
    });
});
