import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithSelectLookupComponent } from './select-lookup.component';

interface Item {
    id: number;
    name: string;
}

describe('TilesmithSelectLookupComponent clear', () => {
    let fixture: ComponentFixture<TilesmithSelectLookupComponent<Item>>;
    let component: TilesmithSelectLookupComponent<Item>;
    const button = () => fixture.nativeElement.querySelector('.sl-clear') as HTMLButtonElement | null;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TilesmithSelectLookupComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TilesmithSelectLookupComponent<Item>);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('items', [{ id: 1, name: 'A' }]);
        fixture.componentRef.setInput('valueKey', 'id');
        fixture.componentRef.setInput('displayKey', 'name');
        fixture.componentRef.setInput('initialValue', 1);
    });

    it('hides the button by default', () => {
        fixture.detectChanges();
        expect(button()).toBeNull();
    });

    it('hides the button when no value is selected', () => {
        fixture.componentRef.setInput('showClear', true);
        fixture.componentRef.setInput('initialValue', null);
        fixture.detectChanges();
        expect(button()).toBeNull();
    });

    it('clears the value and emits selectionChange(null), selectedItem(null), clear', () => {
        fixture.componentRef.setInput('showClear', true);
        fixture.detectChanges();
        const sel: unknown[] = [];
        const items: unknown[] = [];
        let cleared = 0;
        component.selectionChange.subscribe((v) => sel.push(v));
        component.selectedItem.subscribe((v) => items.push(v));
        component.clear.subscribe(() => cleared++);

        button()!.click();
        fixture.detectChanges();

        expect(sel).toEqual([null]);
        expect(items).toEqual([null]);
        expect(cleared).toBe(1);
        expect(component.selectedValue()).toBeNull();
        expect(button()).toBeNull();
        expect(document.activeElement).toBe(fixture.nativeElement.querySelector('[aria-haspopup]'));
    });
});

describe('TilesmithSelectLookupComponent display', () => {
    function create(inputs: Record<string, unknown>): ComponentFixture<TilesmithSelectLookupComponent<Item>> {
        TestBed.configureTestingModule({ imports: [TilesmithSelectLookupComponent] });
        const fixture = TestBed.createComponent(TilesmithSelectLookupComponent<Item>);
        for (const [key, value] of Object.entries({ valueKey: 'id', displayKey: 'name', ...inputs })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    it('shows an item without a display value as empty text, not "null"', () => {
        const item = { id: 1, name: null as unknown as string };
        expect(create({ items: [item] }).componentInstance.display(item)).toBe('');
    });
});

describe('TilesmithSelectLookupComponent panel', () => {
    const ITEMS: Item[] = [
        { id: 1, name: 'Apple' },
        { id: 2, name: 'Banana' },
        { id: 3, name: 'Cherry' },
    ];
    let fixture: ComponentFixture<TilesmithSelectLookupComponent<Item>>;
    let emitted: unknown[];

    const trigger = (): HTMLElement => fixture.nativeElement.querySelector('.sl-trigger');
    const panel = (): HTMLElement | null => document.querySelector('.sl-panel');
    const search = (): HTMLInputElement => document.querySelector('.sl-search-input')!;
    const options = (): HTMLElement[] => Array.from(document.querySelectorAll('.sl-panel [role=option]'));
    const texts = (): string[] => options().map((option) => option.textContent!.trim());
    const picked = (): string[] =>
        options()
            .filter((option) => option.getAttribute('aria-selected') === 'true')
            .map((option) => option.textContent!.trim());

    async function settle(): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    }

    async function press(target: Element, key: string): Promise<void> {
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        await settle();
    }

    async function click(target: Element): Promise<void> {
        for (const type of ['pointerdown', 'pointerup']) target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true }));
        (target as HTMLElement).click();
        await settle();
    }

    async function setup(inputs: Record<string, unknown> = {}): Promise<void> {
        TestBed.configureTestingModule({ imports: [TilesmithSelectLookupComponent] });
        fixture = TestBed.createComponent(TilesmithSelectLookupComponent<Item>);
        const all = { items: ITEMS, valueKey: 'id', displayKey: 'name', label: 'Fruit', ...inputs };
        for (const [key, value] of Object.entries(all)) fixture.componentRef.setInput(key, value);
        emitted = [];
        fixture.componentInstance.selectionChange.subscribe((value) => emitted.push(value));
        document.body.appendChild(fixture.nativeElement);
        await settle();
    }

    afterEach(() => fixture.destroy());

    it('shows the selected text, or the none label when nothing is selected', async () => {
        await setup({ initialValue: 2 });
        expect(trigger().textContent!.trim()).toBe('Banana');

        fixture.componentRef.setInput('initialValue', null);
        await settle();
        expect(trigger().textContent!.trim()).toBe('-- None --');
    });

    it('marks the current choice, then selects another and closes', async () => {
        await setup({ initialValue: 1 });
        await click(trigger());
        expect(texts()).toEqual(['-- None --', 'Apple', 'Banana', 'Cherry']);
        expect(picked()).toEqual(['Apple']);

        await click(options()[2]);

        expect(emitted).toEqual([2]);
        expect(panel()).toBeNull();
        expect(trigger().textContent!.trim()).toBe('Banana');
    });

    it('keeps the value when the selected row is picked again', async () => {
        await setup({ initialValue: 1 });
        await click(trigger());
        await click(options()[1]);

        expect(emitted).toEqual([]);
        expect(panel()).toBeNull();
        expect(fixture.componentInstance.selectedValue()).toBe(1);
    });

    it('goes back to nothing through the none row', async () => {
        await setup({ initialValue: 1 });
        await click(trigger());
        await click(options()[0]);

        expect(emitted).toEqual([null]);
    });

    it('filters from the keyboard and picks with Enter', async () => {
        await setup({ searchable: true, allowNone: false });
        trigger().focus();
        await press(trigger(), 'Enter');
        expect(document.activeElement).toBe(search());

        search().value = 'an';
        search().dispatchEvent(new Event('input'));
        await settle();
        expect(texts()).toEqual(['Banana']);

        await press(search(), 'ArrowDown');
        await press(search(), 'Enter');
        expect(emitted).toEqual([2]);
        expect(document.activeElement).toBe(trigger());
    });

    it('does not open while disabled', async () => {
        await setup({ disabledInput: true });
        await click(trigger());

        expect(panel()).toBeNull();
        expect(trigger().getAttribute('aria-disabled')).toBe('true');
    });

    it('works as a form control', async () => {
        await setup();
        const values: unknown[] = [];
        let touched = 0;
        fixture.componentInstance.registerOnChange((value) => values.push(value));
        fixture.componentInstance.registerOnTouched(() => touched++);
        fixture.componentInstance.writeValue(3);
        await settle();
        expect(trigger().textContent!.trim()).toBe('Cherry');

        await click(trigger());
        document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
        await settle();
        expect(values).toEqual([]);
        expect(touched).toBe(1);
    });
});

describe('TilesmithSelectLookupComponent error', () => {
    it('marks the field invalid and links it to the message', () => {
        const fixture = TestBed.createComponent(TilesmithSelectLookupComponent<Item>);
        for (const [key, value] of Object.entries({ valueKey: 'id', displayKey: 'name', hint: 'One only.' })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        const trigger: HTMLElement = fixture.nativeElement.querySelector('.sl-trigger');
        const note = () => fixture.nativeElement.querySelector('#' + trigger.getAttribute('aria-describedby')).textContent;
        expect(note()).toBe('One only.');
        expect(trigger.hasAttribute('aria-invalid')).toBeFalse();

        fixture.componentRef.setInput('error', 'Pick one.');
        fixture.detectChanges();
        expect(note()).toBe('Pick one.');
        expect(trigger.getAttribute('aria-invalid')).toBe('true');
    });
});
