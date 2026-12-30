import { Component, signal } from '@angular/core';
import { TilesmithBreadcrumbItem, TilesmithBreadcrumbComponent, TilesmithButtonComponent } from 'ngx-tilesmith';

@Component({
    selector: 'app-breadcrumb-demo',
    imports: [TilesmithBreadcrumbComponent, TilesmithButtonComponent],
    templateUrl: './breadcrumb-demo.component.html',
    styleUrls: ['./breadcrumb-demo.component.scss'],
})
export class BreadcrumbDemoComponent {
    loading = signal(false);
    lastAction = signal('—');

    items = signal<TilesmithBreadcrumbItem[]>([
        { label: 'Deliveries', route: '/' },
        { label: 'This week', clickable: false },
        { label: 'Results', active: true },
    ]);

    withActions = signal<TilesmithBreadcrumbItem[]>([
        { label: 'Back to list', action: () => this.lastAction.set('Back to list') },
        { label: 'Filters', action: () => this.lastAction.set('Filters') },
        { label: 'Invoice #4021', active: true },
    ]);

    toggleLoading(): void {
        this.loading.update((value) => !value);
    }
}
