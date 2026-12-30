import { ChangeDetectionStrategy, Component, LOCALE_ID, computed, inject, input, output } from '@angular/core';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';
import { TilesmithGridLabels, TilesmithPageChangeEvent } from './grid.model';

let nextId = 0;

/** The bar under the grid: page size, range shown, page buttons. Controlled, and internal to the grid. */
@Component({
    selector: 'ngx-tilesmith-grid-paginator',
    imports: [TilesmithIconComponent, TilesmithTooltipDirective],
    templateUrl: './grid-paginator.component.html',
    styleUrl: './grid-paginator.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithGridPaginatorComponent {
    readonly pageIndex = input.required<number>();
    readonly pageSize = input.required<number>();
    readonly length = input.required<number>();
    readonly pageSizeOptions = input.required<number[]>();
    readonly labels = input.required<Required<TilesmithGridLabels>>();

    readonly pageChange = output<TilesmithPageChangeEvent>();

    protected readonly sizeId = `ngx-tilesmith-page-size-${nextId++}`;

    /** The size in use is always offered, listed or not. */
    protected readonly sizes = computed(() =>
        [...new Set([...this.pageSizeOptions(), this.pageSize()])].sort((a, b) => a - b),
    );

    private readonly lastPage = computed(() => Math.max(0, Math.ceil(this.length() / this.pageSize()) - 1));
    protected readonly hasPrevious = computed(() => this.pageIndex() > 0);
    protected readonly hasNext = computed(() => this.pageIndex() < this.lastPage());

    /** Thousands separators of the application's language. */
    private readonly numbers = new Intl.NumberFormat(inject(LOCALE_ID));

    protected readonly range = computed(() => {
        const total = this.length();
        const first = this.pageIndex() * this.pageSize() + 1;
        // Past the last page, once rows were removed for instance, nothing is shown.
        const start = first > total ? 0 : first;
        const end = first > total ? 0 : Math.min(first + this.pageSize() - 1, total);
        return this.labels()
            .rangeLabel.replace('{start}', this.numbers.format(start))
            .replace('{end}', this.numbers.format(end))
            .replace('{total}', this.numbers.format(total));
    });

    protected first(): void {
        this.go(0);
    }

    protected previous(): void {
        this.go(Math.min(this.pageIndex() - 1, this.lastPage()));
    }

    protected next(): void {
        this.go(this.pageIndex() + 1);
    }

    protected last(): void {
        this.go(this.lastPage());
    }

    private go(pageIndex: number): void {
        this.pageChange.emit({ pageIndex, pageSize: this.pageSize() });
    }

    /** Stays on the page that holds the first row shown. */
    protected resize(value: string): void {
        const pageSize = Number(value);
        const pageIndex = Math.floor((this.pageIndex() * this.pageSize()) / pageSize);
        this.pageChange.emit({ pageIndex, pageSize });
    }
}
