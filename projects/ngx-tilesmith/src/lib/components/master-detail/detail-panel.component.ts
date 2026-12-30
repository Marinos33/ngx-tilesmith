import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, input, signal, untracked } from '@angular/core';
import { defer, from, isObservable, of } from 'rxjs';
import { TilesmithEmptyStateComponent } from '../empty-state/empty-state.component';
import { TilesmithCellDefDirective } from '../grid/grid-cell-def.directive';
import { TilesmithGridComponent } from '../grid/grid.component';
import { TilesmithColumnDefinition } from '../grid/grid.model';
import { TilesmithDetailCellDefDirective } from './detail-cell-def.directive';
import { TilesmithDetailRows, TilesmithMasterDetailLabels } from './master-detail.model';

/** The content of one opened row. Internal: asks for the detail rows when it appears, unless `cache` has them. */
@Component({
    selector: 'ngx-tilesmith-detail-panel',
    imports: [NgTemplateOutlet, TilesmithCellDefDirective, TilesmithEmptyStateComponent, TilesmithGridComponent],
    template: `
        @if (failed()) {
            <ngx-tilesmith-empty-state
                icon="error"
                [title]="labels().detailsErrorText"
                [actionLabel]="labels().detailsRetryLabel"
                actionIcon="refresh"
                [compact]="true"
                (action)="attempt.set(attempt() + 1)"
            />
        } @else {
            <ngx-tilesmith-grid
                [data]="rows()"
                [totalItemsCount]="rows().length"
                [columns]="columns()"
                [isLoading]="loading()"
                [title]="title()"
                [headingLevel]="headingLevel()"
                [labels]="labels()"
                [noDataText]="labels().detailsEmptyText"
                [showPaginator]="false"
                [showRefreshButton]="false"
                [stickyHeader]="false"
            >
                @for (def of cellDefs(); track def) {
                    <ng-template [ngxTilesmithCellDef]="def.ngxTilesmithDetailCellDef()" let-row let-value="value" let-columnDef="columnDef">
                        <ng-container
                            [ngTemplateOutlet]="def.template"
                            [ngTemplateOutletContext]="{ $implicit: $any(row), row: $any(row), value, columnDef }"
                        />
                    </ng-template>
                }
            </ngx-tilesmith-grid>
        }
    `,
    styleUrl: './detail-panel.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailPanelComponent<T, D> {
    readonly row = input.required<T>();
    readonly load = input.required<(row: T) => TilesmithDetailRows<D>>();
    /** Detail rows already received, by row. Shared by the panels, and replaced when they must be asked for again. */
    readonly cache = input.required<Map<T, D[]>>();
    readonly columns = input.required<TilesmithColumnDefinition<D>[]>();
    readonly cellDefs = input.required<readonly TilesmithDetailCellDefDirective<D>[]>();
    readonly labels = input.required<Required<TilesmithMasterDetailLabels>>();
    readonly title = input('');
    readonly headingLevel = input(3);

    protected readonly rows = signal<D[]>([]);
    protected readonly loading = signal(false);
    protected readonly failed = signal(false);
    protected readonly attempt = signal(0);

    constructor() {
        effect((onCleanup) => {
            this.attempt();
            const [row, load, cache] = [this.row(), this.load(), this.cache()];
            untracked(() => {
                this.failed.set(false);
                const known = cache.get(row);
                if (known) {
                    this.rows.set(known);
                    this.loading.set(false);
                    return;
                }
                this.loading.set(true);
                // `defer`: a `details` that throws is a failed load too.
                const request = defer(() => {
                    const result = load(row);
                    return isObservable(result) || result instanceof Promise ? from(result) : of(result);
                }).subscribe({
                    next: (rows) => {
                        cache.set(row, [...rows]);
                        this.rows.set([...rows]);
                        this.loading.set(false);
                    },
                    error: () => {
                        this.loading.set(false);
                        this.failed.set(true);
                    },
                    // A request that ends without a value has no rows to give.
                    complete: () => this.loading.set(false),
                });
                onCleanup(() => request.unsubscribe());
            });
        });
    }
}
