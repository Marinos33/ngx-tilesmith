import { Component, computed, signal } from '@angular/core';
import {
    TilesmithActionDefinition,
    TilesmithCellDefDirective,
    TilesmithColumnDefinition,
    TilesmithDateRangeChangeEvent,
    TilesmithDetailDefDirective,
    TilesmithFilterDefDirective,
    TilesmithFilterOption,
    TilesmithFilterValues,
    TilesmithGridComponent,
    TilesmithPageChangeEvent,
    TilesmithSortChangeEvent,
    TilesmithStatusComponent,
    TilesmithFilterPanelComponent,
} from 'ngx-tilesmith';

interface Invoice {
    id: number;
    client: string;
    email: string;
    status: 'paid' | 'pending' | 'overdue';
    amount: number;
    issuedAt: Date;
}

@Component({
    selector: 'app-grid-demo',
    imports: [
        TilesmithGridComponent,
        TilesmithCellDefDirective,
        TilesmithDetailDefDirective,
        TilesmithFilterDefDirective,
        TilesmithFilterPanelComponent,
        TilesmithStatusComponent,
    ],
    templateUrl: './grid-demo.component.html',
    styleUrls: ['./grid-demo.component.scss'],
})
export class GridDemoComponent {
    invoices = signal<Invoice[]>([
        { id: 4021, client: 'Nakamura Textiles', email: 'billing@nakamuratextiles.jp', status: 'paid', amount: 3420.5, issuedAt: new Date('2026-08-02') },
        { id: 4022, client: 'Ferreira & Costa', email: 'accounts@ferreiracosta.pt', status: 'pending', amount: 1180.0, issuedAt: new Date('2026-08-11') },
        { id: 4023, client: 'Okonkwo Logistics', email: 'finance@okonkwologistics.ng', status: 'overdue', amount: 890.25, issuedAt: new Date('2026-07-19') },
        { id: 4024, client: 'Lindqvist Data AB', email: 'ap@lindqvistdata.se', status: 'paid', amount: 5250.0, issuedAt: new Date('2026-08-22') },
        { id: 4025, client: 'Delacroix Studio', email: 'contact@delacroixstudio.fr', status: 'pending', amount: 640.75, issuedAt: new Date('2026-08-27') },
        { id: 4026, client: 'Reyes Manufacturing', email: 'billing@reyesmfg.mx', status: 'overdue', amount: 2310.9, issuedAt: new Date('2026-07-05') },
        { id: 4027, client: 'Petrov Systems', email: 'finance@petrovsystems.bg', status: 'paid', amount: 1975.4, issuedAt: new Date('2026-08-14') },
        { id: 4028, client: 'Haddad Consulting', email: 'invoices@haddadconsulting.ae', status: 'pending', amount: 3080.0, issuedAt: new Date('2026-08-30') },
    ]);

    totalInvoices = signal<number>(this.invoices().length);

    // Filter panel example: the page owns the active values and does the filtering.
    filterValues = signal<TilesmithFilterValues>({ client: [], status: [] });
    readonly clientChoices = this.invoices().map((i) => ({ id: i.id, name: i.client }));
    readonly statusChoices = ['paid', 'pending', 'overdue'].map((s) => ({ id: s, name: s[0].toUpperCase() + s.slice(1) }));
    filteredInvoices = computed(() => {
        const { client, status } = this.filterValues();
        return this.invoices().filter(
            (i) => (!client?.length || client.includes(i.id)) && (!status?.length || status.includes(i.status)),
        );
    });
    isLoading = signal<boolean>(false);

    infiniteRows = signal<Invoice[]>(this.makeRows(0, 20));
    infiniteEvents = signal(0);

    private makeRows(from: number, count: number): Invoice[] {
        return Array.from({ length: count }, (_, i) => ({
            id: 5000 + from + i,
            client: `Client ${from + i + 1}`,
            email: `client${from + i + 1}@example.com`,
            status: (['paid', 'pending', 'overdue'] as const)[(from + i) % 3],
            amount: 100 + (from + i) * 7,
            issuedAt: new Date('2026-08-01'),
        }));
    }

    loadMore(): void {
        this.infiniteEvents.update((n) => n + 1);
        this.infiniteRows.update((rows) => [...rows, ...this.makeRows(rows.length, 20)]);
    }
    detailLabel = (row: Invoice): string => `Show the lines of invoice #${row.id}`;

    lastEvent = signal<string>('—');

    /** How far along the payment is, as a part of a disc. */
    readonly statuses = {
        paid: { fill: 'full', tone: 'primary' },
        pending: { fill: 'half', tone: 'accent' },
        overdue: { fill: 'quarter', tone: 'danger' },
    } as const;

    columns: TilesmithColumnDefinition<Invoice>[] = [
        { columnDef: 'id', header: 'Invoice', cell: (r) => `#${r.id}`, sortable: true, width: '110px', card: 'subtitle' },
        { columnDef: 'client', header: 'Client', cell: (r) => r.client, sortable: true, card: 'title' },
        { columnDef: 'email', header: 'Email', cell: (r) => r.email, card: 'hidden' },
        {
            columnDef: 'status',
            header: 'Status',
            cell: (r) => r.status,
            sortable: true,
            width: '120px',
            card: 'end',
        },
        {
            columnDef: 'amount',
            header: 'Amount',
            cell: (r) => `€${r.amount.toFixed(2)}`,
            sortable: true,
            type: 'number',
            align: 'right',
            width: '130px',
            card: 'end',
        },
        {
            columnDef: 'issuedAt',
            header: 'Issued',
            cell: (r) => r.issuedAt.toLocaleDateString(),
            sortable: true,
            type: 'date',
            width: '130px',
            card: 'subtitle',
        },
    ];

    /**
     * Deliberately more columns than fit: at the default `columnMinWidth` of
     * 120px these need 1440px, so the table overflows its container and
     * scrolls horizontally instead of compressing every column.
     */
    wideColumns: TilesmithColumnDefinition<Invoice>[] = [
        { columnDef: 'id', header: 'Invoice', cell: (r) => `#${r.id}`, sortable: true },
        { columnDef: 'client', header: 'Client', cell: (r) => r.client, sortable: true },
        { columnDef: 'email', header: 'Email', cell: (r) => r.email },
        { columnDef: 'status', header: 'Status', cell: (r) => r.status, sortable: true },
        {
            columnDef: 'amount',
            header: 'Amount',
            cell: (r) => `€${r.amount.toFixed(2)}`,
            sortable: true,
            type: 'number',
            align: 'right',
        },
        {
            columnDef: 'issuedAt',
            header: 'Issued',
            cell: (r) => r.issuedAt.toLocaleDateString(),
            sortable: true,
            type: 'date',
        },
        { columnDef: 'reference', header: 'Reference', cell: (r) => `INV-${r.id}-A` },
        { columnDef: 'currency', header: 'Currency', cell: () => 'EUR' },
        { columnDef: 'terms', header: 'Payment terms', cell: () => 'Net 30' },
        { columnDef: 'owner', header: 'Account manager', cell: () => 'M. Dupont' },
        {
            columnDef: 'vat',
            header: 'VAT',
            cell: (r) => `€${(r.amount * 0.2).toFixed(2)}`,
            type: 'number',
            align: 'right',
        },
        { columnDef: 'country', header: 'Country', cell: (r) => r.email.split('.').pop() ?? '' },
    ];

    actions: TilesmithActionDefinition<Invoice>[] = [
        { icon: 'visibility', label: 'View', action: (r) => this.log(`View #${r.id}`) },
        { icon: 'download', label: 'Download PDF', action: (r) => this.log(`Download #${r.id}`) },
        {
            icon: 'mark_email_read',
            label: 'Send reminder',
            action: (r) => this.log(`Reminder sent for #${r.id}`),
            showCondition: (r) => r.status !== 'paid',
        },
        { icon: 'delete', label: 'Delete', color: 'warn', action: (r) => this.log(`Delete #${r.id}`) },
    ];

    filterOptions: TilesmithFilterOption[] = [
        { value: 'paid', label: 'Paid' },
        { value: 'pending', label: 'Pending' },
        { value: 'overdue', label: 'Overdue' },
    ];

    onRefresh(event: TilesmithPageChangeEvent): void {
        this.isLoading.set(true);
        this.log(`Refresh requested (page ${event.pageIndex}, size ${event.pageSize})`);
        setTimeout(() => this.isLoading.set(false), 900);
    }

    onSearch(term: string): void {
        this.log(`Search: "${term}"`);
    }

    onFilter(filter: string): void {
        this.log(`Filter: ${filter || 'none'}`);
    }

    onSort(sort: TilesmithSortChangeEvent): void {
        this.log(`Sort: ${sort.active} ${sort.direction || 'none'}`);
    }

    onDateRange(range: TilesmithDateRangeChangeEvent): void {
        const start = range.startDate?.toLocaleDateString() ?? '…';
        const end = range.endDate?.toLocaleDateString() ?? '…';
        this.log(`Date range: ${start} → ${end}`);
    }

    onRowClick(row: Invoice): void {
        this.log(`Row clicked: #${row.id}`);
    }

    onAdd(): void {
        this.log('Add invoice clicked');
    }

    private log(message: string): void {
        this.lastEvent.set(message);
    }
}
