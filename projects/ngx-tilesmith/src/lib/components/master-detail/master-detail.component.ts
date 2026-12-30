import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    contentChildren,
    effect,
    input,
    output,
    untracked,
    viewChild,
} from '@angular/core';
import { TilesmithCellDefDirective } from '../grid/grid-cell-def.directive';
import { TilesmithDetailDefDirective } from '../grid/grid-detail-def.directive';
import { TilesmithGridComponent } from '../grid/grid.component';
import {
    TilesmithActionDefinition,
    TilesmithColumnDefinition,
    TilesmithPageChangeEvent,
    TilesmithSortChangeEvent,
} from '../grid/grid.model';
import { TilesmithDetailCellDefDirective } from './detail-cell-def.directive';
import { DetailPanelComponent } from './detail-panel.component';
import { DEFAULT_MASTER_DETAIL_LABELS, TilesmithDetailRows, TilesmithMasterDetailLabels } from './master-detail.model';

/**
 * A grid whose rows open on a second grid: an order and its lines, a client and its invoices. The detail rows
 * are asked for when a row is first opened, and kept until `data` changes. For free content under a row,
 * use `ngx-tilesmith-grid` with `ngxTilesmithDetailDef`.
 */
@Component({
    selector: 'ngx-tilesmith-master-detail',
    imports: [
        DetailPanelComponent,
        NgTemplateOutlet,
        TilesmithCellDefDirective,
        TilesmithDetailDefDirective,
        TilesmithGridComponent,
    ],
    templateUrl: './master-detail.component.html',
    styleUrl: './master-detail.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithMasterDetailComponent<T = unknown, D = unknown> {
    readonly data = input.required<T[]>();
    readonly columns = input.required<TilesmithColumnDefinition<T>[]>();
    readonly detailColumns = input.required<TilesmithColumnDefinition<D>[]>();
    /** Gives the detail rows of a row: an array, or an Observable or a Promise of one. */
    readonly details = input.required<(row: T) => TilesmithDetailRows<D>>();

    /** Number of rows on the server. By default `data` is all there is. */
    readonly totalItemsCount = input<number | undefined>(undefined);
    readonly title = input('');
    /** Level of the title in the outline of the page; the title of a detail is one level under. */
    readonly headingLevel = input(2);
    /** Title of an opened row, e.g. `(order) => 'Lines of ' + order.id`. */
    readonly detailTitle = input<((row: T) => string) | undefined>(undefined);
    /** Opening a row closes the one that was open. */
    readonly singleOpen = input(false);
    readonly actions = input<TilesmithActionDefinition<T>[]>([]);
    readonly isLoading = input(false);
    readonly showSearchBar = input(false);
    readonly showRefreshButton = input(false);
    readonly showPaginator = input(true);
    readonly defaultPageSize = input(25);
    /** What identifies a row, e.g. `(row) => row.id`: a row that was fetched again stays open. */
    readonly rowId = input<((row: T) => unknown) | undefined>(undefined);
    /** What names a row in the labels of its buttons. By default, the text of its title column. */
    readonly rowLabel = input<((row: T) => string) | undefined>(undefined);
    readonly noDataText = input('No data available');
    readonly labels = input<TilesmithMasterDetailLabels>({});

    readonly pageChange = output<TilesmithPageChangeEvent>();
    readonly sortChange = output<TilesmithSortChangeEvent>();
    readonly searchChange = output<string>();
    readonly refresh = output<TilesmithPageChangeEvent>();

    protected readonly cellDefs = contentChildren<TilesmithCellDefDirective<T>>(TilesmithCellDefDirective);
    protected readonly detailCellDefs = contentChildren<TilesmithDetailCellDefDirective<D>>(TilesmithDetailCellDefDirective);
    protected readonly grid = viewChild.required<TilesmithGridComponent<T>>(TilesmithGridComponent);

    protected readonly mergedLabels = computed(() => ({ ...DEFAULT_MASTER_DETAIL_LABELS, ...this.labels() }));

    /** A new map, so nothing kept, each time the rows or the way to load them change. */
    protected readonly cache = computed(() => {
        this.data();
        this.details();
        return new Map<T, D[]>();
    });

    constructor() {
        effect(() => {
            const { expandedRows } = this.grid();
            const open = [...expandedRows()];
            if (this.singleOpen() && open.length > 1) untracked(() => expandedRows.set(new Set(open.slice(-1))));
        });
    }

    /** Opens the row, or closes it. */
    toggle(row: T): void {
        this.grid().toggleDetail(row);
    }

    closeAll(): void {
        this.grid().expandedRows.set(new Set());
    }
}
