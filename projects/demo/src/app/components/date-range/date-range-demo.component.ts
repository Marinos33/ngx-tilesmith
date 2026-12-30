import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import {
    TILESMITH_DEFAULT_DATE_PRESETS,
    TilesmithDateRangeChangeEvent,
    TilesmithDateRangeComponent,
    TilesmithEmptyStateComponent,
} from 'ngx-tilesmith';

interface Order {
    product: string;
    client: string;
    orderedAt: Date;
}

@Component({
    selector: 'app-date-range-demo',
    imports: [TilesmithDateRangeComponent, TilesmithEmptyStateComponent, DatePipe],
    templateUrl: './date-range-demo.component.html',
    styleUrl: './date-range-demo.component.scss',
})
export class DateRangeDemoComponent {
    readonly presets = TILESMITH_DEFAULT_DATE_PRESETS;

    readonly startDate = signal<Date | null>(null);
    readonly endDate = signal<Date | null>(null);
    readonly lastEvent = signal<string>('—');

    private readonly orders: Order[] = [
        { product: 'Oak writing desk', client: 'Nakamura Textiles', orderedAt: this.daysAgo(1) },
        { product: 'Desk lamp, brass', client: 'Ferreira & Costa', orderedAt: this.daysAgo(3) },
        { product: 'Office chair', client: 'Okonkwo Logistics', orderedAt: this.daysAgo(9) },
        { product: 'Filing cabinet', client: 'Delacroix Studio', orderedAt: this.daysAgo(20) },
        { product: 'Meeting table', client: 'Reyes Manufacturing', orderedAt: this.daysAgo(45) },
    ];

    /** Filtered locally so the empty state below is reachable by picking a range. */
    readonly visibleOrders = computed(() => {
        const start = this.startDate();
        const end = this.endDate();
        return this.orders.filter((order) => {
            if (start && order.orderedAt < start) return false;
            if (end) {
                const endOfDay = new Date(end);
                endOfDay.setHours(23, 59, 59, 999);
                if (order.orderedAt > endOfDay) return false;
            }
            return true;
        });
    });

    onRangeChange(range: TilesmithDateRangeChangeEvent): void {
        this.startDate.set(range.startDate);
        this.endDate.set(range.endDate);
        const format = (date: Date | null) => date?.toLocaleDateString() ?? '—';
        this.lastEvent.set(`rangeChange — ${format(range.startDate)} → ${format(range.endDate)}`);
    }

    clearRange(): void {
        this.onRangeChange({ startDate: null, endDate: null });
    }

    private daysAgo(days: number): Date {
        const date = new Date();
        date.setDate(date.getDate() - days);
        date.setHours(9, 0, 0, 0);
        return date;
    }
}
