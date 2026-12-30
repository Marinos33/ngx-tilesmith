import { Component, computed, signal } from '@angular/core';
import {
    TilesmithColumnDefinition,
    TilesmithFilterChange,
    TilesmithFilterDefDirective,
    TilesmithFilterValues,
    TilesmithGridComponent,
    TilesmithFilterPanelComponent,
} from 'ngx-tilesmith';

interface Row {
    id: number;
    client: number;
    order: number;
    status: number;
}

const CLIENTS = [
    { id: 1, name: 'Acme' },
    { id: 2, name: 'Globex' },
];
const ORDERS = [
    { id: 10, name: 'Order A (Acme)', clientId: 1 },
    { id: 11, name: 'Order B (Acme)', clientId: 1 },
    { id: 20, name: 'Order C (Globex)', clientId: 2 },
];
const STATUSES = [
    { id: 1, name: 'Waiting' },
    { id: 2, name: 'Succeeded' },
    { id: 3, name: 'Failed' },
];
const ROWS: Row[] = [
    { id: 1, client: 1, order: 10, status: 1 },
    { id: 2, client: 1, order: 11, status: 2 },
    { id: 3, client: 2, order: 20, status: 3 },
    { id: 4, client: 2, order: 20, status: 2 },
];

@Component({
    selector: 'app-filter-panel-demo',
    imports: [TilesmithGridComponent, TilesmithFilterPanelComponent, TilesmithFilterDefDirective],
    templateUrl: './filter-panel-demo.component.html',
})
export class FilterPanelDemoComponent {
    readonly clients = CLIENTS;
    readonly orders = ORDERS;
    readonly statuses = STATUSES;

    readonly active = signal<TilesmithFilterValues>({ client: [], order: [], status: [] });

    readonly rows = computed(() => {
        const { client, order, status } = this.active();
        const ok = (selected: (string | number)[] | undefined, id: number): boolean => !selected?.length || selected.includes(id);
        return ROWS.filter((r) => ok(client, r.client) && ok(order, r.order) && ok(status, r.status));
    });

    readonly columns: TilesmithColumnDefinition<Row>[] = [
        { columnDef: 'id', header: 'ID', cell: (r) => String(r.id) },
        { columnDef: 'client', header: 'Client', cell: (r) => CLIENTS.find((c) => c.id === r.client)?.name ?? '' },
        { columnDef: 'order', header: 'Order', cell: (r) => ORDERS.find((o) => o.id === r.order)?.name ?? '' },
        { columnDef: 'status', header: 'Status', cell: (r) => STATUSES.find((s) => s.id === r.status)?.name ?? '' },
    ];

    /** Dependency hook: an order whose client is no longer selected is dropped. */
    readonly clearIncompatibleOrder = ({ values }: TilesmithFilterChange): Partial<TilesmithFilterValues> => {
        const clients = values['client'];
        if (!clients.length) return {};
        const allowed = new Set(ORDERS.filter((o) => clients.includes(o.clientId)).map((o) => o.id));
        return { order: values['order'].filter((id) => allowed.has(id as number)) };
    };
}
