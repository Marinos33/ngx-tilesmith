import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithFilterDefDirective } from './filter-def.directive';
import { TilesmithGridComponent } from '../grid/grid.component';
import { TilesmithFilterPanelComponent } from './filter-panel.component';
import { TilesmithFilterChange, TilesmithFilterValues } from './filter-panel.model';

const CLIENTS = [
    { id: 1, name: 'Acme' },
    { id: 2, name: 'Globex' },
];
const ORDERS = [
    { id: 10, name: 'Order A' },
    { id: 20, name: 'Order B' },
];
/** Order 10 belongs to client 1 only. */
const clearIncompatibleOrder = ({ values }: TilesmithFilterChange): Partial<TilesmithFilterValues> =>
    values['client'].includes(1) ? {} : { order: values['order'].filter((id) => id !== 10) };

@Component({
    imports: [TilesmithFilterPanelComponent, TilesmithFilterDefDirective],
    template: `
        <ngx-tilesmith-filter-panel [values]="active()" (applied)="onApplied($event)">
            <ngx-tilesmith-filter-def key="client" label="Client" [main]="true" [options]="clients" [onChange]="hook" />
            <ngx-tilesmith-filter-def key="order" label="Order" [main]="true" [options]="orders" />
            <ngx-tilesmith-filter-def key="status" label="Status" [options]="clients" />
        </ngx-tilesmith-filter-panel>
    `,
})
class HostComponent {
    readonly clients = CLIENTS;
    readonly orders = ORDERS;
    readonly hook = clearIncompatibleOrder;
    readonly active = signal<TilesmithFilterValues>({ client: [1], order: [10], status: [] });
    readonly emitted: TilesmithFilterValues[] = [];

    onApplied(values: TilesmithFilterValues): void {
        this.emitted.push(values);
        this.active.set(values);
    }
}

@Component({
    imports: [TilesmithFilterPanelComponent, TilesmithFilterDefDirective],
    template: `
        <ngx-tilesmith-filter-panel [values]="active()" (applied)="active.set($event)">
            <ngx-tilesmith-filter-def key="a" label="A" [main]="true" [options]="clients" [onChange]="boom" />
            <ngx-tilesmith-filter-def key="a" label="Duplicate" [main]="true" [options]="orders" />
            <ng-template ngxTilesmithFilterDef key="custom" label="Custom" [main]="true" let-value let-setValue="setValue">
                <button type="button" class="custom-field" (click)="setValue([5])">{{ value.length }}</button>
            </ng-template>
        </ngx-tilesmith-filter-panel>
    `,
})
class TemplateHostComponent {
    readonly clients = CLIENTS;
    readonly orders = ORDERS;
    readonly active = signal<TilesmithFilterValues>({ a: [1], custom: [] });
    readonly boom = (): never => {
        throw new Error('hook failed');
    };
}

@Component({
    imports: [TilesmithFilterPanelComponent],
    template: `<ngx-tilesmith-filter-panel [values]="{}" />`,
})
class EmptyHostComponent {}

@Component({
    imports: [TilesmithFilterPanelComponent, TilesmithFilterDefDirective, TilesmithGridComponent],
    template: `
        <ngx-tilesmith-grid [columns]="[]" [data]="[]" [totalItemsCount]="0">
            <ngx-tilesmith-filter-panel ngxTilesmithGridFilters [values]="{ a: [] }">
                <ngx-tilesmith-filter-def key="a" label="A" [options]="[]" />
            </ngx-tilesmith-filter-panel>
        </ngx-tilesmith-grid>
    `,
})
class GridHostComponent {}

const q = <T extends Element>(selector: string): T | null => document.querySelector<T>(selector);
const buttonByText = (text: string): HTMLButtonElement =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('.fp-panel button')).find((b) => b.textContent?.trim() === text)!;

describe('TilesmithFilterPanelComponent', () => {
    let fixture: ComponentFixture<HostComponent>;
    let host: HostComponent;
    let panel: TilesmithFilterPanelComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
        fixture = TestBed.createComponent(HostComponent);
        host = fixture.componentInstance;
        fixture.detectChanges();
        panel = fixture.debugElement.children[0].componentInstance;
    });

    it('shows only the main filters by default', () => {
        panel.open();
        expect(panel.draftDefs().map((d) => d.key())).toEqual(['client', 'order']);
    });

    it('does not remember the shown filters between mounts', () => {
        panel.open();
        panel.toggleShown('status', true);
        panel.apply();

        const second = TestBed.createComponent(HostComponent);
        second.detectChanges();
        const other: TilesmithFilterPanelComponent = second.debugElement.children[0].componentInstance;
        other.open();
        expect(other.draftDefs().map((d) => d.key())).toEqual(['client', 'order']);
    });

    it('cancel emits nothing and leaves the active filters untouched', () => {
        panel.open();
        panel.change('client', [2]);
        panel.cancel();

        expect(host.emitted).toEqual([]);
        expect(panel.values()).toEqual({ client: [1], order: [10], status: [] });
        panel.open();
        expect(panel.draft()['client']).toEqual([1]);
    });

    it('apply emits the draft', () => {
        panel.open();
        panel.change('order', [20]);
        panel.apply();

        expect(host.emitted).toEqual([{ client: [1], order: [20], status: [] }]);
    });

    it('reset clears the draft and restores the main filters, without emitting', () => {
        panel.open();
        panel.toggleShown('status', true);
        panel.reset();

        expect(panel.draft()).toEqual({ client: [], order: [], status: [] });
        expect(panel.draftDefs().map((d) => d.key())).toEqual(['client', 'order']);
        expect(host.emitted).toEqual([]);
    });

    it('changing the client clears the incompatible order through the onChange hook', () => {
        panel.open();
        panel.change('client', [2]);

        expect(panel.draft()).toEqual({ client: [2], order: [], status: [] });
    });

    it('keeps a compatible order when the client changes', () => {
        panel.open();
        panel.change('client', [1, 2]);

        expect(panel.draft()['order']).toEqual([10]);
    });

    it('hides a filter and empties its value in the draft', () => {
        panel.open();
        panel.toggleShown('order', false);

        expect(panel.draftDefs().map((d) => d.key())).toEqual(['client']);
        expect(panel.draft()['order']).toEqual([]);
    });

    it('renders one chip per active value and a click removes it', () => {
        const chips = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('.fp-chip'));
        expect(chips().map((c) => c.textContent?.trim().replace(/\s*close$/, ''))).toEqual(['Acme', 'Order A']);

        chips()[1].click();
        fixture.detectChanges();

        expect(host.emitted).toEqual([{ client: [1], order: [], status: [] }]);
        expect(chips().length).toBe(1);
    });

    describe('in the DOM', () => {
        const open = async (): Promise<void> => {
            fixture.nativeElement.querySelector('.fp-trigger').click();
            fixture.detectChanges();
            await fixture.whenStable();
        };

        it('opens a modal dialog from the trigger', async () => {
            const trigger: HTMLElement = fixture.nativeElement.querySelector('.fp-trigger');
            expect(trigger.getAttribute('aria-expanded')).toBe('false');

            await open();

            expect(trigger.getAttribute('aria-expanded')).toBe('true');
            const dialog = q('.fp-panel')!;
            expect(dialog.getAttribute('role')).toBe('dialog');
            expect(dialog.getAttribute('aria-modal')).toBe('true');
            expect(dialog.getAttribute('aria-label')).toBe('Advanced filters');
        });

        it('the Apply button emits the draft and closes', async () => {
            await open();
            panel.change('order', [20]);
            buttonByText('Apply').click();
            fixture.detectChanges();

            expect(host.emitted).toEqual([{ client: [1], order: [20], status: [] }]);
            expect(q('.fp-panel')).toBeNull();
        });

        it('a click on the backdrop closes the panel when nothing changed', async () => {
            await open();
            expect(q('.cdk-overlay-backdrop')?.classList).toContain('cdk-overlay-transparent-backdrop');

            q<HTMLElement>('.cdk-overlay-backdrop')!.click();
            fixture.detectChanges();

            expect(q('.fp-panel')).toBeNull();
            expect(host.emitted).toEqual([]);
        });

        it('a click on the backdrop keeps a changed draft, and says why the panel stays', async () => {
            await open();
            panel.change('order', [20]);
            q<HTMLElement>('.cdk-overlay-backdrop')!.click();
            fixture.detectChanges();

            expect(q('.fp-pending')?.textContent).toBe('Apply or cancel your changes first');
            expect(document.activeElement).toBe(buttonByText('Apply'));
            expect(panel.draft()['order']).toEqual([20]);

            buttonByText('Cancel').click();
            await open();
            expect(q('.fp-pending')?.textContent).toBe('');
        });

        it('counts a change of the displayed filters as a change', async () => {
            await open();
            panel.toggleShown('status', true);
            q<HTMLElement>('.cdk-overlay-backdrop')!.click();
            fixture.detectChanges();
            expect(q('.fp-panel')).not.toBeNull();
        });

        it('the Cancel button and Escape close without emitting', async () => {
            await open();
            panel.change('order', [20]);
            buttonByText('Cancel').click();
            fixture.detectChanges();
            expect(q('.fp-panel')).toBeNull();

            await open();
            document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            fixture.detectChanges();
            expect(q('.fp-panel')).toBeNull();
            expect(host.emitted).toEqual([]);
        });
    });

    it('keeps a filter that already has a value visible when the panel opens', () => {
        host.active.set({ client: [], order: [], status: [2] });
        fixture.detectChanges();

        panel.open();

        expect(panel.draftDefs().map((d) => d.key())).toEqual(['client', 'order', 'status']);
    });

    it('moves focus to the Filters button when a chip is removed', () => {
        const chip: HTMLElement = fixture.nativeElement.querySelector('.fp-chip');
        chip.focus();

        chip.click();

        expect(document.activeElement).toBe(fixture.nativeElement.querySelector('.fp-trigger'));
    });

    it('removing a chip runs the dependency hook on the active values', () => {
        const acme = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.fp-chip')).find((c) =>
            c.textContent?.includes('Acme'),
        )!;
        acme.click();

        expect(host.emitted).toEqual([{ client: [], order: [], status: [] }]);
    });

    it('gives each chip an accessible name with its filter', () => {
        const labels = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.fp-chip')).map((c) =>
            c.getAttribute('aria-label'),
        );
        expect(labels).toEqual(['Remove Client: Acme', 'Remove Order: Order A']);
    });
});

describe('TilesmithFilterPanelComponent definitions', () => {
    it('hides the button when no filter is declared', () => {
        const fixture = TestBed.createComponent(EmptyHostComponent);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('.fp-trigger')).toBeNull();
    });

    it('renders a custom ng-template field and feeds it setValue', () => {
        const fixture = TestBed.createComponent(TemplateHostComponent);
        fixture.detectChanges();
        const panel: TilesmithFilterPanelComponent = fixture.debugElement.children[0].componentInstance;

        panel.open();
        fixture.detectChanges();
        q<HTMLButtonElement>('.custom-field')!.click();

        expect(panel.draft()['custom']).toEqual([5]);
    });

    it('keeps the first of two filters with the same key and logs the other', () => {
        const error = spyOn(console, 'error');
        const fixture = TestBed.createComponent(TemplateHostComponent);
        fixture.detectChanges();
        const panel: TilesmithFilterPanelComponent = fixture.debugElement.children[0].componentInstance;

        expect(panel.defs().map((d) => d.label())).toEqual(['A', 'Custom']);
        expect(error).toHaveBeenCalledWith('ngx-tilesmith-filter-panel: duplicate filter key "a"');
    });

    it('leaves the draft untouched when an onChange hook throws', () => {
        spyOn(console, 'error');
        const fixture = TestBed.createComponent(TemplateHostComponent);
        fixture.detectChanges();
        const panel: TilesmithFilterPanelComponent = fixture.debugElement.children[0].componentInstance;

        panel.open();
        expect(() => panel.change('a', [2])).toThrowError('hook failed');
        expect(panel.draft()['a']).toEqual([1]);
    });

    it('hands the hook every declared key even when values is partial', () => {
        const seen: TilesmithFilterValues[] = [];
        @Component({
            imports: [TilesmithFilterPanelComponent, TilesmithFilterDefDirective],
            template: `
                <ngx-tilesmith-filter-panel [values]="active" (applied)="out = $event">
                    <ngx-tilesmith-filter-def key="client" label="Client" [options]="clients" [onChange]="hook" />
                    <ngx-tilesmith-filter-def key="order" label="Order" [options]="orders" />
                </ngx-tilesmith-filter-panel>
            `,
        })
        class PartialHostComponent {
            readonly clients = CLIENTS;
            readonly orders = ORDERS;
            readonly active: TilesmithFilterValues = { client: [1] };
            out: TilesmithFilterValues | null = null;
            readonly hook = ({ values }: TilesmithFilterChange): void => {
                seen.push(values);
            };
        }
        const fixture = TestBed.createComponent(PartialHostComponent);
        fixture.detectChanges();

        (fixture.nativeElement.querySelector('.fp-chip') as HTMLElement).click();

        expect(seen[0]['order']).toEqual([]);
        expect(fixture.componentInstance.out).toEqual({ client: [], order: [] });
    });

    it('picks up definitions wrapped in other elements or control flow', () => {
        @Component({
            imports: [TilesmithFilterPanelComponent, TilesmithFilterDefDirective],
            template: `
                <ngx-tilesmith-filter-panel [values]="{}">
                    <div><ngx-tilesmith-filter-def key="in-div" label="In div" /></div>
                    @if (show) {
                        <ngx-tilesmith-filter-def key="in-if" label="In if" />
                    }
                </ngx-tilesmith-filter-panel>
            `,
        })
        class WrappedHostComponent {
            readonly show = true;
        }
        const fixture = TestBed.createComponent(WrappedHostComponent);
        fixture.detectChanges();
        const panel: TilesmithFilterPanelComponent = fixture.debugElement.children[0].componentInstance;

        expect(panel.defs().map((d) => d.key())).toEqual(['in-div', 'in-if']);
    });

    it('is projected into the grid filter bar through ngxTilesmithGridFilters', () => {
        const fixture = TestBed.createComponent(GridHostComponent);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('.ngx-tilesmith-filter-bar ngx-tilesmith-filter-panel')).not.toBeNull();
    });
});

describe('TilesmithFilterPanelComponent on Escape', () => {
    it('closes when nothing changed, and keeps pending changes', () => {
        const fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        const panel: TilesmithFilterPanelComponent = fixture.debugElement.children[0].componentInstance;
        const escape = new KeyboardEvent('keydown', { key: 'Escape' });

        panel.open();
        panel.onOverlayKeydown(escape);
        expect(panel.isOpen()).toBeFalse();

        panel.open();
        panel.change('client', [2]);
        panel.onOverlayKeydown(escape);
        expect(panel.isOpen()).toBeTrue();
        expect(panel.closeRefused()).toBeTrue();
    });
});
