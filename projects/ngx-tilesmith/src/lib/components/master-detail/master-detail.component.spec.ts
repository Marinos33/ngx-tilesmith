import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { TilesmithCellDefDirective } from '../grid/grid-cell-def.directive';
import { TilesmithColumnDefinition } from '../grid/grid.model';
import { TilesmithDetailCellDefDirective } from './detail-cell-def.directive';
import { TilesmithMasterDetailComponent } from './master-detail.component';
import { TilesmithDetailRows } from './master-detail.model';

interface Order {
    id: number;
    client: string;
}
interface Line {
    product: string;
    price: number;
}

@Component({
    imports: [TilesmithCellDefDirective, TilesmithDetailCellDefDirective, TilesmithMasterDetailComponent],
    template: `
        <ngx-tilesmith-master-detail
            title="Orders"
            [data]="orders()"
            [columns]="columns"
            [details]="details()"
            [detailColumns]="detailColumns"
            [detailTitle]="titleOf"
            [singleOpen]="singleOpen()"
            [rowId]="idOf"
        >
            <ng-template ngxTilesmithCellDef="client" let-value="value"><b>{{ value }}</b></ng-template>
            <ng-template ngxTilesmithDetailCellDef="product" [ngxTilesmithDetailCellDefFor]="lines" let-row><i>{{ row.product }}</i></ng-template>
        </ngx-tilesmith-master-detail>
    `,
})
class HostComponent {
    readonly view = viewChild.required<TilesmithMasterDetailComponent<Order, Line>>(TilesmithMasterDetailComponent);
    readonly lines: Line[] = [
        { product: 'Lamp', price: 20 },
        { product: 'Desk', price: 300 },
    ];
    readonly orders = signal<Order[]>([
        { id: 1, client: 'Acme' },
        { id: 2, client: 'Globex' },
    ]);
    readonly asked: number[] = [];
    readonly answer = signal<(order: Order) => TilesmithDetailRows<Line>>(() => this.lines);
    readonly details = signal((order: Order): TilesmithDetailRows<Line> => {
        this.asked.push(order.id);
        return this.answer()(order);
    });
    readonly singleOpen = signal(false);
    readonly columns: TilesmithColumnDefinition<Order>[] = [
        { columnDef: 'id', header: 'Order', cell: (order) => String(order.id) },
        { columnDef: 'client', header: 'Client', cell: (order) => order.client },
    ];
    readonly detailColumns: TilesmithColumnDefinition<Line>[] = [
        { columnDef: 'product', header: 'Product', cell: (line) => line.product, sortable: true },
        { columnDef: 'price', header: 'Price', cell: (line) => String(line.price) },
    ];
    readonly titleOf = (order: Order): string => `Lines of ${order.id}`;
    readonly idOf = (order: Order): number => order.id;
}

describe('TilesmithMasterDetailComponent', () => {
    let fixture: ComponentFixture<HostComponent>;
    let host: HostComponent;
    let el: HTMLElement;

    const masterRows = () => Array.from(el.querySelectorAll<HTMLElement>('[data-row-index]')).filter((row) => !row.closest('ngx-tilesmith-detail-panel'));
    const panels = () => Array.from(el.querySelectorAll<HTMLElement>('ngx-tilesmith-detail-panel'));
    const lineRows = (panel: HTMLElement) => Array.from(panel.querySelectorAll('[data-row-index]'), (row) => row.textContent?.replace(/\s+/g, ' ').trim());

    async function open(index: number): Promise<void> {
        masterRows()[index].querySelector<HTMLElement>('td:last-child')!.click();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    beforeEach(() => {
        fixture = TestBed.createComponent(HostComponent);
        host = fixture.componentInstance;
        el = fixture.nativeElement;
        fixture.detectChanges();
    });

    it('opens the detail rows of a clicked row, under a title of the next level', async () => {
        expect(host.asked).toEqual([]);
        await open(0);

        expect(host.asked).toEqual([1]);
        expect(lineRows(panels()[0])).toEqual(['Lamp20', 'Desk300']);
        const title = panels()[0].querySelector('h2')!;
        expect(title.textContent).toBe('Lines of 1');
        expect(title.getAttribute('aria-level')).toBe('3');
        expect(panels()[0].querySelector('ngx-tilesmith-grid-paginator')).toBeNull();
    });

    it('draws both grids with the templates given for their columns', async () => {
        await open(0);
        expect(masterRows()[0].querySelector('b')?.textContent).toBe('Acme');
        expect(panels()[0].querySelector('i')?.textContent).toBe('Lamp');
    });

    it('asks once per row, until data changes', async () => {
        await open(0);
        await open(0);
        expect(panels().length).toBe(0);
        await open(0);
        expect(host.asked).toEqual([1]);

        host.orders.set([{ id: 1, client: 'Acme' }]);
        await fixture.whenStable();
        expect(panels().length).withContext('kept open by rowId').toBe(1);
        expect(host.asked).toEqual([1, 1]);
    });

    it('shows a request in progress, and drops it when the row closes', async () => {
        const request = new Subject<Line[]>();
        host.answer.set(() => request);
        await open(0);
        expect(panels()[0].querySelector('[role=progressbar]')).not.toBeNull();

        await open(0);
        expect(request.observed).toBeFalse();
    });

    it('accepts a promise', async () => {
        host.answer.set(() => Promise.resolve(host.lines));
        await open(0);
        await fixture.whenStable();
        fixture.detectChanges();
        expect(lineRows(panels()[0]).length).toBe(2);
    });

    it('says that there is nothing', async () => {
        host.answer.set(() => []);
        await open(0);
        expect(panels()[0].textContent).toContain('No details');
    });

    it('offers to try again after a failure, thrown or received', async () => {
        const failures: (() => Observable<Line[]>)[] = [
            () => throwError(() => new Error('offline')),
            () => {
                throw new Error('bug');
            },
        ];
        for (const [index, failure] of failures.entries()) {
            host.answer.set(failure);
            await open(index);
            const panel = panels()[index];
            expect(panel.textContent).toContain('The details could not be loaded');

            host.answer.set(() => of(host.lines));
            panel.querySelector<HTMLElement>('button')!.click();
            await fixture.whenStable();
            fixture.detectChanges();
            expect(lineRows(panel).length).toBe(2);
        }
    });

    it('keeps several rows open, or only the last one', async () => {
        await open(0);
        await open(1);
        expect(panels().length).toBe(2);

        host.singleOpen.set(true);
        await fixture.whenStable();
        expect(panels().length).toBe(1);
        expect(panels()[0].textContent).toContain('Lines of 2');

        host.view().closeAll();
        await fixture.whenStable();
        expect(panels().length).toBe(0);
    });

    it('moves with the arrow keys from one main row to the next, over the detail rows', async () => {
        await open(0);
        document.body.appendChild(el);
        masterRows()[0].focus();
        masterRows()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        expect(document.activeElement).toBe(masterRows()[1]);
    });
});
