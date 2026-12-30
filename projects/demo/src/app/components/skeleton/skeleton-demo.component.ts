import { Component, signal } from '@angular/core';
import { TilesmithEmptyStateComponent, TilesmithSkeletonComponent, TilesmithButtonComponent } from 'ngx-tilesmith';

interface Order {
    id: number;
    product: string;
    client: string;
}

@Component({
    selector: 'app-skeleton-demo',
    imports: [TilesmithButtonComponent, TilesmithSkeletonComponent, TilesmithEmptyStateComponent],
    templateUrl: './skeleton-demo.component.html',
    styleUrl: './skeleton-demo.component.scss',
})
export class SkeletonDemoComponent {
    readonly loading = signal<boolean>(true);
    readonly orders = signal<Order[]>([]);

    private readonly sample: Order[] = [
        { id: 1, product: 'Oak writing desk', client: 'Nakamura Textiles' },
        { id: 2, product: 'Desk lamp, brass', client: 'Ferreira & Costa' },
        { id: 3, product: 'Office chair', client: 'Okonkwo Logistics' },
    ];

    /** Stands in for a request: the three states run in sequence. */
    reload(withResults: boolean): void {
        this.loading.set(true);
        this.orders.set([]);
        setTimeout(() => {
            this.orders.set(withResults ? this.sample : []);
            this.loading.set(false);
        }, 1600);
    }
}
