import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
    TilesmithEmptyStateComponent,
    TilesmithButtonComponent,
    TilesmithCellDefDirective,
    TilesmithColumnDefinition,
    TilesmithGridComponent,
    TilesmithIconComponent,
    TilesmithPatternComponent,
    TilesmithRadioGroupComponent,
    TilesmithRadioOption,
    TilesmithSelectLookupComponent,
    TilesmithStatusComponent,
    TilesmithSwitchComponent,
    TilesmithTabComponent,
    TilesmithTabsComponent,
    TilesmithTextFieldComponent,
    TilesmithToast,
} from 'ngx-tilesmith';
import { DEMO_GROUPS } from '../demo-pages';
import { ThemeEditorComponent } from '../theme/theme-editor.component';

interface Order {
    id: number;
    client: string;
    status: 'Paid' | 'Pending' | 'Overdue';
    amount: number;
}

@Component({
    selector: 'app-home',
    imports: [
        TilesmithEmptyStateComponent,
        ReactiveFormsModule,
        RouterLink,
        ThemeEditorComponent,
        TilesmithButtonComponent,
        TilesmithCellDefDirective,
        TilesmithGridComponent,
        TilesmithIconComponent,
        TilesmithPatternComponent,
        TilesmithRadioGroupComponent,
        TilesmithSelectLookupComponent,
        TilesmithStatusComponent,
        TilesmithSwitchComponent,
        TilesmithTabComponent,
        TilesmithTabsComponent,
        TilesmithTextFieldComponent,
    ],
    templateUrl: './home.component.html',
    styleUrls: ['./home.component.scss'],
})
export class HomeComponent {
    private readonly toast = inject(TilesmithToast);

    protected readonly groups = DEMO_GROUPS;
    protected readonly count = DEMO_GROUPS.reduce((total, group) => total + group.pages.length, 0);

    protected readonly statuses = {
        Paid: { fill: 'full', tone: 'primary' },
        Pending: { fill: 'half', tone: 'accent' },
        Overdue: { fill: 'quarter', tone: 'danger' },
    } as const;

    protected readonly orders = signal<Order[]>([
        { id: 4021, client: 'Nakamura Textiles', status: 'Paid', amount: 3420.5 },
        { id: 4022, client: 'Ferreira & Costa', status: 'Pending', amount: 1180 },
        { id: 4023, client: 'Okonkwo Logistics', status: 'Overdue', amount: 890.25 },
        { id: 4024, client: 'Lindqvist Data AB', status: 'Paid', amount: 5250 },
    ]);
    protected readonly total = computed(() => this.orders().length);

    protected readonly columns: TilesmithColumnDefinition<Order>[] = [
        { columnDef: 'id', header: 'Order', cell: (order) => `#${order.id}`, width: '100px', card: 'subtitle' },
        { columnDef: 'client', header: 'Client', cell: (order) => order.client, card: 'title' },
        { columnDef: 'status', header: 'Status', cell: (order) => order.status, card: 'end' },
        { columnDef: 'amount', header: 'Amount', cell: (order) => `€${order.amount.toFixed(2)}`, type: 'number', align: 'right', card: 'end' },
    ];

    protected readonly tiles = [
        { id: 1, name: 'Terracotta 15 × 15' },
        { id: 2, name: 'Delft blue 13 × 13' },
        { id: 3, name: 'Zellige 10 × 10' },
        { id: 4, name: 'Encaustic 20 × 20' },
    ];
    protected readonly deliveries: TilesmithRadioOption<string>[] = [
        { value: 'home', label: 'Delivered' },
        { value: 'workshop', label: 'Collected' },
    ];

    protected readonly form = new FormGroup({
        client: new FormControl('', { nonNullable: true, validators: Validators.required }),
        tile: new FormControl<number | null>(2),
        delivery: new FormControl('home', { nonNullable: true }),
        sample: new FormControl(true, { nonNullable: true }),
    });
    protected readonly saving = signal(false);

    protected order(): void {
        this.form.markAllAsTouched();
        if (this.form.invalid) return;
        this.saving.set(true);
        setTimeout(() => {
            const client = this.form.controls.client.value;
            this.orders.update((orders) => [{ id: orders[0].id + orders.length, client, status: 'Pending', amount: 640 }, ...orders]);
            this.saving.set(false);
            this.form.controls.client.reset();
            this.toast.success(`Order added for ${client}`);
        }, 900);
    }
}
