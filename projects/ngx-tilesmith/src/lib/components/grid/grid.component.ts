import { BreakpointObserver } from '@angular/cdk/layout';
import { SelectionModel } from '@angular/cdk/collections';
import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { CdkTableModule } from '@angular/cdk/table';
import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    ChangeDetectorRef,
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    LOCALE_ID,
    OnDestroy,
    OnInit,
    TemplateRef,
    afterNextRender,
    afterRenderEffect,
    computed,
    contentChild,
    contentChildren,
    effect,
    inject,
    input,
    linkedSignal,
    output,
    signal,
    untracked,
} from '@angular/core';
import { outputFromObservable, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Observable, Subject, debounceTime, distinctUntilChanged, map } from 'rxjs';

import { TilesmithButtonComponent } from '../button/button.component';
import { TilesmithDateRangeComponent } from '../date-range/date-range.component';
import { TilesmithCellContext, TilesmithCellDefDirective } from './grid-cell-def.directive';
import { TilesmithDetailContext, TilesmithDetailDefDirective } from './grid-detail-def.directive';
import { TILESMITH_DEFAULT_DATE_PRESETS, TilesmithDateRangeChangeEvent, TilesmithDateRangePreset } from '../date-range/date-range.model';
import { TilesmithEmptyStateComponent } from '../empty-state/empty-state.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithMenuComponent } from '../menu/menu.component';
import { TilesmithSelectLookupComponent } from '../select-lookup/select-lookup.component';
import { TilesmithSkeletonComponent } from '../skeleton/skeleton.component';
import { DRAG_START_DELAY } from '../../utils/drag';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';
import { TilesmithGridPaginatorComponent } from './grid-paginator.component';
import { carryOver } from './grid-rows';
import { sortRows, textCollator } from './grid-sort';

import {
    TilesmithActionDefinition,
    TilesmithColumnAlignment,
    TilesmithColumnCardSlot,
    TilesmithColumnDefinition,
    TilesmithFilterOption,
    TilesmithGridLabels,
    TilesmithPageChangeEvent,
    TilesmithSortChangeEvent,
    DEFAULT_GRID_LABELS,
} from './grid.model';

/**
 * Width of the checkbox column, mirrored by `.ngx-tilesmith-checkbox-column` in the stylesheet.
 * Not a custom property: `tableMinWidth()` counts it, so a CSS-only override would under-count the total.
 */
const SELECTION_COLUMN_WIDTH = 44;

/** Same contract as `SELECTION_COLUMN_WIDTH`, for `.ngx-tilesmith-expand-column`. */
const EXPAND_COLUMN_WIDTH = 48;

/** Column ids of the detail feature: the expand button and the full-width detail cell. */
const EXPAND_COLUMN = 'expand';
const DETAIL_COLUMN = 'expandedDetail';

/** What a row can hold that reacts to a click by itself. */
const ROW_CONTROLS =
    'a, button, input, label, select, summary, textarea, [contenteditable], [role="button"], [role="checkbox"], [role="combobox"], [role="switch"], .ngx-tilesmith-action-buttons';

/** One press of Alt + arrow on a column header. */
const KEYBOARD_RESIZE_STEP = 10;

let nextId = 0;

/** Named action colours; anything else is used as a CSS colour. */
const ACTION_COLORS: Record<string, string> = {
    primary: 'var(--_primary)',
    accent: 'var(--_ink)',
    warn: 'var(--_danger)',
};

/**
 * A data grid with search, filters, sorting, column resize/reorder, row actions,
 * selection and pagination. Data is owned by the caller, one page at a time.
 */
@Component({
    selector: 'ngx-tilesmith-grid',
    imports: [
        CdkDrag,
        CdkDropList,
        CdkMenuItem,
        CdkMenuTrigger,
        CdkTableModule,
        TilesmithEmptyStateComponent,
        NgTemplateOutlet,
        TilesmithSkeletonComponent,
        TilesmithButtonComponent,
        TilesmithDateRangeComponent,
        TilesmithGridPaginatorComponent,
        TilesmithIconComponent,
        TilesmithMenuComponent,
        TilesmithSelectLookupComponent,
        TilesmithTooltipDirective,
    ],
    templateUrl: './grid.component.html',
    styleUrls: ['./grid.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithGridComponent<T = unknown> implements OnInit, OnDestroy {
    private destroyRef = inject(DestroyRef);
    private host = inject(ElementRef<HTMLElement>);
    private changeDetectorRef = inject(ChangeDetectorRef);
    private injector = inject(Injector);
    private readonly document = inject(DOCUMENT);
    private readonly collator = textCollator(inject(LOCALE_ID));

    showSearchBar = input<boolean>(false);
    showFilter = input<boolean>(false);
    /**
     * Whether to show a search box inside the filter dropdown to filter the available options.
     * Useful when there are many filter options.
     * @default true
     */
    showFilterSearch = input<boolean>(true);
    showDateRangeFilter = input<boolean>(false);
    showAddButton = input<boolean>(false);
    showRefreshButton = input<boolean>(true);
    showRemoveButton = input<boolean>(false);
    showSelectionColumn = input<boolean>(false);
    enableColumnResizing = input<boolean>(true);
    /** Without it, `data` is everything there is to see. */
    showPaginator = input<boolean>(true);

    data = input.required<T[]>();

    /**
     * What identifies a row, e.g. `(row) => row.id`. With it, the selection is kept from one page to the next and
     * follows a row that was fetched again. Without it, only the rows still in `data`, as the same objects, stay selected.
     */
    rowId = input<((row: T) => unknown) | undefined>(undefined);

    /**
     * Accessible name of a row's expand button, e.g. `(row) => 'Details of ' + row.name`.
     * Falls back to `labels().toggleDetailsLabel`. Only used with an `ngxTilesmithDetailDef` template.
     */
    detailLabel = input<((row: T) => string) | undefined>(undefined);
    /**
     * What names a row, e.g. `(row) => row.reference`. Added to the accessible name of its checkbox and buttons,
     * which would otherwise all read the same. By default, the text of the card title column, or of the first one.
     */
    rowLabel = input<((row: T) => string) | undefined>(undefined);
    isLoading = input<boolean>(false);
    totalItemsCount = input.required<number>();
    columns = input.required<TilesmithColumnDefinition<T>[]>();
    actions = input<TilesmithActionDefinition<T>[]>();
    filterOptions = input<TilesmithFilterOption[]>([]);
    pageSizeOptions = input<number[]>([10, 25, 50, 100]);
    defaultPageSize = input<number>(25);
    defaultSortColumn = input<string>('');
    defaultSortDirection = input<'asc' | 'desc'>('asc');
    defaultFilterOption = input<TilesmithFilterOption | null>(null);
    noDataText = input<string>('No data available');
    /** Icon for the empty state. Pass `''` for none. */
    noDataIcon = input<string>('inbox');
    /** One sentence under the empty-state heading — why it is empty, what would change that. */
    noDataMessage = input<string>('');
    /** Renders an action button in the empty state when set. */
    noDataActionLabel = input<string>('');
    /** Quick ranges for the date filter. Empty hides the menu. */
    dateRangePresets = input<TilesmithDateRangePreset[]>(TILESMITH_DEFAULT_DATE_PRESETS);
    title = input<string>('');
    /** Level of the title in the outline of the page. */
    headingLevel = input<number>(2);
    actionsColumnWidth = input<string>('auto');
    actionsColumnAlign = input<TilesmithColumnAlignment>('center');
    dateRangeLabel = input<string>('Date Range');
    defaultStartDate = input<Date | null>(null);
    defaultEndDate = input<Date | null>(null);

    /**
     * Custom labels for all UI text elements.
     * Useful for internationalization or customization.
     * Partial object - only override the labels you need.
     */
    labels = input<TilesmithGridLabels>({});

    /**
     * Text to display when a cell value is null, undefined, or empty.
     * @default '/'
     */
    emptyValuePlaceholder = input<string>('/');

    /**
     * Whether to enable sticky header row.
     * @default true
     */
    stickyHeader = input<boolean>(true);

    /**
     * Maximum number of actions to show as buttons before collapsing into a menu.
     * @default 4
     */
    maxActionButtons = input<number>(4);

    /**
     * Floor width in pixels of a column with no `width` (or `auto`); `%` widths count for nothing. The table's
     * min-width sums these floors, so it scrolls instead of squeezing. Drag-resize stops at `resizeFloorWidth`.
     * @default 120
     */
    columnMinWidth = input<number>(120);
    /**
     * More rows can be loaded: scrolling near the bottom emits `scrollReachedBottom`
     * (infinite scroll), held back while `isLoading`. Needs a bounded grid height.
     */
    hasNext = input<boolean>(false);

    /** What replaces the table under 600px: one card per row (see `TilesmithColumnDefinition.card`), or the same table, scrolled sideways. */
    mobileLayout = input<'cards' | 'table'>('cards');

    add = output<void>();
    refresh = output<TilesmithPageChangeEvent>();
    pageChange = output<TilesmithPageChangeEvent>();
    sortChange = output<TilesmithSortChangeEvent>();
    filterChange = output<string>();
    searchChange = output<string>();
    dateRangeChange = output<TilesmithDateRangeChangeEvent>();
    /** The empty state's action button was pressed. */
    noDataAction = output<void>();
    remove = output<void>();
    selectionChange = output<T[]>();
    private readonly rowClicks = new Subject<T>();
    private readonly rowClickListeners = signal(0);
    /** A row was clicked, or Enter was pressed on it. Rows only look and act clickable while something listens. */
    rowClick = outputFromObservable(
        new Observable<T>((subscriber) => {
            untracked(() => this.rowClickListeners.update((count) => count + 1));
            subscriber.add(() => untracked(() => this.rowClickListeners.update((count) => count - 1)));
            return this.rowClicks.subscribe(subscriber);
        }),
    );
    readonly rowsAreClickable = computed(() => this.rowClickListeners() > 0);
    columnReorder = output<TilesmithColumnDefinition<T>[]>();
    /** The table was scrolled within 150px of its bottom while `hasNext` is true; during `isLoading` it waits for the load to end. */
    scrollReachedBottom = output<void>();

    /** A bottom reach seen during a load. Looked at again once when the load ends: dropped, the next page never came. */
    private bottomReachedWhileLoading = false;

    onScroll(event: Event): void {
        if (!this.hasNext() || !this.isNearBottom(event.target as HTMLElement)) return;
        // A scroll gesture fires many events: emitting during a load asks for the same page again each time.
        if (this.isLoading()) {
            this.bottomReachedWhileLoading = true;
            return;
        }
        this.scrollReachedBottom.emit();
    }

    /** The rows that were too few to fill the grid when the next page was last asked for. */
    private filledFrom: T[] | null = null;

    /** Never true for a grid that grows with its rows: it would load every page in a row. */
    private hasSpareHeight(): boolean {
        const wrapper: HTMLElement | null = this.host.nativeElement.querySelector('.ngx-tilesmith-table-wrapper');
        const content = wrapper?.lastElementChild;
        if (!wrapper || !content) return false;
        return content.getBoundingClientRect().bottom < wrapper.getBoundingClientRect().top + wrapper.clientHeight - 1;
    }

    private isNearBottom(el: HTMLElement): boolean {
        return el.scrollTop + el.clientHeight >= el.scrollHeight - 150;
    }

    /**
     * `<ng-template ngxTilesmithCellDef="columnDef">` templates projected by the caller, one per column
     * it renders itself. Columns without one keep the plain text of their `cell()`.
     */
    private readonly cellDefs = contentChildren<TilesmithCellDefDirective<T>>(TilesmithCellDefDirective);

    private readonly cellTemplates = computed<Map<string, TemplateRef<TilesmithCellContext<T>>>>(
        () => new Map(this.cellDefs().map((def) => [def.ngxTilesmithCellDef(), def.template])),
    );

    /**
     * the `<ng-template ngxTilesmithDetailDef>` projected by the caller.
     * Its presence turns the detail feature on: an expand column, and a
     * full-width row under each opened row.
     */
    private readonly detailDef = contentChild<TilesmithDetailDefDirective<T>>(TilesmithDetailDefDirective);

    readonly hasDetail = computed(() => !!this.detailDef());

    /** Rows currently opened. One that leaves `data` is closed. */
    readonly expandedRows = signal<ReadonlySet<T>>(new Set<T>());

    readonly detailColumns = [DETAIL_COLUMN];

    /** Only rows of a grid with a detail template get the detail row. */
    readonly hasDetailRow = (): boolean => this.hasDetail();

    selection = signal<SelectionModel<T>>(new SelectionModel<T>(true, []));

    /** The rows given by `data`, or by `updateData()` since then. */
    private readonly currentData = linkedSignal<T[]>(() => this.data());

    /** What the table shows: the current page, in the order of the sorted column. */
    readonly rows = computed<T[]>(() => sortRows(this.currentData(), this.currentSort(), this.collator));

    /**
     * Seeded from `columns()`, then rewritten in place by drag-reorder and resize. With `linkedSignal`,
     * a new `columns()` reseeds the order and the user's arrangement survives every other change.
     */
    reorderableColumns = linkedSignal<TilesmithColumnDefinition<T>[]>(() => [...this.columns()]);

    /**
     * Reading `defaultPageSize()` in the constructor returned its declared
     * default rather than the bound value — inputs are not resolved that
     * early, so `[defaultPageSize]="50"` was silently ignored.
     */
    pageSize = linkedSignal<number>(() => this.defaultPageSize());
    /** Zero-based. */
    pageIndex = signal<number>(0);
    searchTerm = signal<string>('');
    selectedFilter = signal<string>('');
    currentSort = linkedSignal<TilesmithSortChangeEvent | null>(() =>
        this.defaultSortColumn() ? { active: this.defaultSortColumn(), direction: this.defaultSortDirection() } : null,
    );
    startDate = signal<Date | null>(null);
    endDate = signal<Date | null>(null);
    isColumnResizing = signal<boolean>(false);

    /** Column order plus the two structural columns the table draws itself. */
    displayedColumns = computed<string[]>(() => {
        const columnDefs = this.reorderableColumns().map((column) => column.columnDef);
        if (this.hasDetail()) columnDefs.unshift(EXPAND_COLUMN);
        if (this.showSelectionColumn()) columnDefs.unshift('select');
        if ((this.actions() ?? []).length > 0) columnDefs.push('actions');
        return columnDefs;
    });

    /**
     * Total width the columns need at their declared (or floor) widths, bound to the table's `min-width`
     * so `.ngx-tilesmith-table-wrapper` scrolls: `width: 100%` alone would shrink the columns instead.
     */
    tableMinWidth = computed<string>(() => {
        const columnsWidth = this.reorderableColumns().reduce(
            (total, column) => total + this.columnPxWidth(column.width),
            0,
        );
        const selectionWidth = this.showSelectionColumn() ? SELECTION_COLUMN_WIDTH : 0;
        const expandWidth = this.hasDetail() ? EXPAND_COLUMN_WIDTH : 0;
        const actionsWidth =
            (this.actions() ?? []).length > 0 ? this.columnPxWidth(this.actionsColumnWidth()) : 0;
        return `${columnsWidth + selectionWidth + expandWidth + actionsWidth}px`;
    });

    mergedLabels = computed<Required<TilesmithGridLabels>>(() => ({
        ...DEFAULT_GRID_LABELS,
        ...this.labels(),
    }));

    /**
     * whether columns have been reordered or resized away from
     * their original definition, so the "reset columns" affordance can only
     * show up when it would actually do something.
     */
    columnsAreCustomized = computed<boolean>(() => {
        const original = this.columns();
        const current = this.reorderableColumns();
        if (original.length !== current.length) return true;
        return original.some((col, i) => {
            const cur = current[i];
            return !cur || cur.columnDef !== col.columnDef || cur.width !== col.width;
        });
    });

    private readonly isMobile = toSignal(
        inject(BreakpointObserver).observe('(max-width: 600px)').pipe(map((state) => state.matches)),
        { initialValue: false },
    );

    /** One card per row, with a compact toolbar, instead of the table. */
    readonly showsCards = computed(() => this.isMobile() && this.mobileLayout() === 'cards');

    /** Columns of each part of a card, in their current order. */
    readonly cardColumns = computed<Record<TilesmithColumnCardSlot, TilesmithColumnDefinition<T>[]>>(() => {
        const columns = this.reorderableColumns();
        const hasTitle = columns.some((column) => column.card === 'title');
        const slotOf = (column: TilesmithColumnDefinition<T>, index: number): TilesmithColumnCardSlot =>
            column.card ?? (!hasTitle && index === 0 ? 'title' : 'detail');
        const slots: Record<TilesmithColumnCardSlot, TilesmithColumnDefinition<T>[]> = {
            title: [],
            subtitle: [],
            end: [],
            detail: [],
            hidden: [],
        };
        columns.forEach((column, index) => slots[slotOf(column, index)].push(column));
        return slots;
    });

    readonly sortableColumns = computed(() => this.reorderableColumns().filter((column) => column.sortable));

    /** Fields the compact toolbar keeps behind its button. */
    readonly hasFoldedFields = computed(
        () =>
            (this.showFilter() && this.filterOptions().length > 0) ||
            this.showDateRangeFilter() ||
            this.sortableColumns().length > 0,
    );
    readonly foldedFieldsOpen = signal(false);

    /** Filters in use behind that button. */
    readonly foldedFilterCount = computed(() => {
        const defaultFilter = this.defaultFilterOption();
        const neutral = defaultFilter ? this.filterOptionValue(defaultFilter) : '';
        const filtered = this.showFilter() && !['', neutral].includes(this.selectedFilter());
        const dated = this.showDateRangeFilter() && (this.startDate() !== null || this.endDate() !== null);
        return Number(filtered) + Number(dated);
    });

    readonly foldedFieldsLabel = computed(() => {
        const label = this.mergedLabels().filtersToggleLabel;
        return this.foldedFilterCount() > 0 ? `${label}, ${this.foldedFilterCount()}` : label;
    });

    private readonly uid = nextId++;
    readonly foldedFieldsId = `ngx-tilesmith-grid-fields-${this.uid}`;
    readonly sortFieldId = `ngx-tilesmith-grid-sort-${this.uid}`;

    readonly sortChoices = computed(() =>
        this.sortableColumns().flatMap((column) =>
            (['asc', 'desc'] as const).map((direction) => ({
                active: column.columnDef,
                direction,
                selected: this.sortDirection(column) === direction,
                label: this.fillLabel(
                    direction === 'asc' ? this.mergedLabels().sortAscendingText : this.mergedLabels().sortDescendingText,
                    { column: column.header },
                ),
            })),
        ),
    );

    protected readonly dragStartDelay = DRAG_START_DELAY;

    /** Index of the only row in the tab order: the arrow keys reach the others. It follows its row when others are added. */
    protected readonly activeRow = linkedSignal<T[], number>({
        source: this.rows,
        computation: (rows, previous) => (previous ? Math.max(0, rows.indexOf(previous.source[previous.value])) : 0),
    });

    /** Read out after a column was moved or resized from the keyboard. */
    readonly columnAnnouncement = signal('');

    // Column resizing state
    private isResizing = false;
    private resizingColumn: string | null = null;
    private startX = 0;
    private startWidth = 0;
    /** Lower bound for a drag-resize, deliberately below `columnMinWidth()` — see that input's doc. */
    private resizeFloorWidth = 50;
    /** Upper bound for a drag-resize. Flat, deliberately not container-relative: the table scrolls instead. */
    private maxColumnWidth = 800;

    private readonly boundOnPointerMove = this.onPointerMove.bind(this);
    private readonly boundOnPointerUp = this.onPointerUp.bind(this);

    private readonly search$ = new Subject<string>();
    private readonly filter$ = new Subject<string>();
    private readonly dateRange$ = new Subject<TilesmithDateRangeChangeEvent>();

    private datesClearedManually = signal<boolean>(false);

    constructor() {
        effect(() => {
            const defaultFilter = this.defaultFilterOption();
            // `selectedFilter` is not tracked: re-running on the user's own pick put the
            // default back over an option whose value is empty ("All").
            if (defaultFilter !== null && untracked(this.selectedFilter) === '') {
                this.selectedFilter.set(this.filterOptionValue(defaultFilter));
                setTimeout(() => {
                    this.filter$.next(this.filterOptionValue(defaultFilter));
                });
            }
        });

        effect(() => {
            const defaultStart = this.defaultStartDate();
            const defaultEnd = this.defaultEndDate();

            // Only the defaults are tracked. Re-running on the user's own changes
            // refilled an end date they had left empty after a clear.
            untracked(() => {
                if (this.datesClearedManually()) return;

                if (defaultStart !== null && this.startDate() === null) {
                    this.startDate.set(defaultStart);
                }

                if (defaultEnd !== null && this.endDate() === null) {
                    this.endDate.set(defaultEnd);
                }

                if (
                    (defaultStart !== null || defaultEnd !== null) &&
                    (this.startDate() !== null || this.endDate() !== null)
                ) {
                    setTimeout(() => {
                        this.emitDateRangeChange();
                    });
                }
            });
        });

        effect(() => {
            const rows = this.currentData();
            untracked(() => this.followRows(rows));
        });

        // A first page shorter than the grid cannot be scrolled: ask for the next one, once per `data`.
        afterRenderEffect({
            read: () => {
                const rows = this.currentData();
                if (!this.hasNext() || this.isLoading() || rows.length === 0 || rows === this.filledFrom) return;
                if (!this.hasSpareHeight()) return;
                this.filledFrom = rows;
                this.scrollReachedBottom.emit();
            },
        });

        // After render, so the rows the load brought are counted: with them in, the
        // bottom has usually moved away and nothing is emitted.
        afterRenderEffect({
            read: () => {
                if (this.isLoading() || !this.bottomReachedWhileLoading) return;
                this.bottomReachedWhileLoading = false;
                const wrapper = this.host.nativeElement.querySelector('.ngx-tilesmith-table-wrapper');
                if (untracked(this.hasNext) && wrapper && this.isNearBottom(wrapper)) this.scrollReachedBottom.emit();
            },
        });

        // The SelectionModel is mutated in place, which no signal sees: without this,
        // `clearSelection()` called by the page leaves the OnPush view showing the old ticks.
        this.selection()
            .changed.pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.changeDetectorRef.markForCheck());

        this.search$
            .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
            .subscribe((term) => {
                this.pageIndex.set(0);
                this.searchChange.emit(term);
            });

        this.filter$
            .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
            .subscribe((filter) => {
                this.pageIndex.set(0);
                this.filterChange.emit(filter);
            });

        this.dateRange$
            .pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
            .subscribe((dateRange) => {
                this.pageIndex.set(0);
                this.dateRangeChange.emit(dateRange);
            });
    }

    ngOnInit(): void {
        const sort = this.currentSort();
        if (!sort) return;
        const timer = setTimeout(() => this.sortChange.emit(sort));
        this.destroyRef.onDestroy(() => clearTimeout(timer));
    }

    onPageChange(page: TilesmithPageChangeEvent): void {
        this.pageIndex.set(page.pageIndex);
        this.pageSize.set(page.pageSize);
        this.pageChange.emit(page);
    }

    /** `''` when the grid is not sorted by this column. */
    sortDirection(column: TilesmithColumnDefinition<T>): string {
        const sort = this.currentSort();
        return sort?.active === column.columnDef ? sort.direction : '';
    }

    /** `null` for a column that cannot be sorted: the attribute would promise it can. */
    ariaSort(column: TilesmithColumnDefinition<T>): string | null {
        if (!column.sortable) return null;
        const direction = this.sortDirection(column);
        return direction === '' ? 'none' : direction === 'asc' ? 'ascending' : 'descending';
    }

    /** Ascending, then descending, then unsorted. The order changes, so the first page is shown again. */
    toggleSort(column: TilesmithColumnDefinition<T>): void {
        const next: Record<string, string> = { '': 'asc', asc: 'desc', desc: '' };
        this.sortBy({ active: column.columnDef, direction: next[this.sortDirection(column)] });
    }

    /** The mobile sort field: `index` is a position in `sortChoices()`, -1 the default order. */
    onSortFieldChange(index: number): void {
        const choice = this.sortChoices()[index];
        this.sortBy({ active: choice?.active ?? this.currentSort()?.active ?? '', direction: choice?.direction ?? '' });
    }

    private sortBy(sort: TilesmithSortChangeEvent): void {
        this.pageIndex.set(0);
        this.currentSort.set(sort);
        this.sortChange.emit(sort);
    }

    /** Shift + arrow moves the column, Alt + arrow resizes it. */
    onHeaderKeydown(event: KeyboardEvent, column: TilesmithColumnDefinition<T>): void {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        const step = event.key === 'ArrowLeft' ? -1 : 1;
        if (event.shiftKey && !event.altKey) {
            event.preventDefault();
            this.moveColumn(column, step);
        } else if (event.altKey && !event.shiftKey && this.enableColumnResizing()) {
            // Otherwise the browser goes back or forward in its history.
            event.preventDefault();
            this.resizeColumn(column, (event.currentTarget as HTMLElement).offsetWidth + step * KEYBOARD_RESIZE_STEP);
        }
    }

    private moveColumn(column: TilesmithColumnDefinition<T>, step: number): void {
        const columns = [...this.reorderableColumns()];
        const from = columns.indexOf(column);
        const to = from + step;
        if (to < 0 || to >= columns.length) return;

        moveItemInArray(columns, from, to);
        this.reorderableColumns.set(columns);
        this.columnReorder.emit(columns);
        this.announceColumn(this.mergedLabels().columnMovedText, { column: column.header, position: to + 1, total: columns.length });
        // The header row is rendered again: put the focus back on the column that moved.
        afterNextRender(
            () => {
                const header: HTMLElement | undefined = this.host.nativeElement.querySelectorAll('th[cdkDrag]')[to];
                (header?.querySelector<HTMLElement>('.ngx-tilesmith-sort') ?? header)?.focus();
            },
            { injector: this.injector },
        );
    }

    private resizeColumn(column: TilesmithColumnDefinition<T>, proposed: number): void {
        const width = Math.max(this.resizeFloorWidth, Math.min(this.maxColumnWidth, proposed));
        const columns = this.reorderableColumns().map((col) => (col === column ? { ...col, width: `${width}px` } : col));
        this.reorderableColumns.set(columns);
        this.columnReorder.emit(columns);
        this.announceColumn(this.mergedLabels().columnResizedText, { column: column.header, width });
    }

    readonly columnShortcuts = computed(
        () => 'Shift+ArrowLeft Shift+ArrowRight' + (this.enableColumnResizing() ? ' Alt+ArrowLeft Alt+ArrowRight' : ''),
    );

    private announceColumn(template: string, values: Record<string, string | number>): void {
        this.columnAnnouncement.set(this.fillLabel(template, values));
    }

    private fillLabel(template: string, values: Record<string, string | number>): string {
        return Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, () => String(value)), template);
    }

    ngOnDestroy(): void {
        this.stopListeningToPointer();
        this.document.body.style.userSelect = '';
        this.document.body.style.cursor = '';
    }

    updateSearchTerm(value: string): void {
        this.searchTerm.set(value);
        this.search$.next(value);
    }

    updateSelectedFilter(value: string): void {
        this.selectedFilter.set(value);
        this.filter$.next(value);
    }

    resetFilter(): void {
        const defaultFilter = this.defaultFilterOption();
        if (defaultFilter !== null) {
            this.selectedFilter.set(this.filterOptionValue(defaultFilter));
            this.filter$.next(this.filterOptionValue(defaultFilter));
        } else {
            this.selectedFilter.set('');
            this.filter$.next('');
        }
    }

    onAddClick(): void {
        this.add.emit();
    }

    onRemoveClick(): void {
        this.remove.emit();
    }

    onRefreshClick(): void {
        this.refresh.emit({ pageIndex: this.pageIndex(), pageSize: this.pageSize() });
        if (this.selection().hasValue()) this.clearSelection();
    }

    executeAction(action: TilesmithActionDefinition<T>, element: T): void {
        if (this.isActionDisabled(action, element)) {
            return;
        }
        action.action(element);
    }

    isActionDisabled(action: TilesmithActionDefinition<T>, element: T): boolean {
        return action.disabled ? action.disabled(element) : false;
    }

    /** Tooltip of an action button: the reason when disabled (if given), the label otherwise. */
    getActionTooltip(action: TilesmithActionDefinition<T>, element: T): string {
        if (this.isActionDisabled(action, element) && action.disabledTooltip) {
            return typeof action.disabledTooltip === 'function' ? action.disabledTooltip(element) : action.disabledTooltip;
        }
        return this.getActionLabel(action, element);
    }

    shouldShowAction(action: TilesmithActionDefinition<T>, element: T): boolean {
        return action.showCondition ? action.showCondition(element) : true;
    }

    updateData(data: T[]): void {
        this.currentData.set(data);
    }

    resetPaginator(): void {
        this.pageIndex.set(0);
    }

    onRowClick(row: T, event: MouseEvent): void {
        const control = (event.target as HTMLElement).closest(ROW_CONTROLS);
        // Not a control that holds the whole grid.
        if (control && this.host.nativeElement.contains(control)) return;

        this.rowClicks.next(row);
    }

    /** Enter opens the focused row, the up and down arrows move to the next one. */
    onRowKeydown(event: KeyboardEvent, row: T, index: number): void {
        // Not the keys pressed on a control of the row.
        if (!this.rowsAreClickable() || event.target !== event.currentTarget) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            this.rowClicks.next(row);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const next = index + (event.key === 'ArrowDown' ? 1 : -1);
            // A grid opened under a row numbers its own rows the same way.
            const rows: NodeListOf<HTMLElement> = this.host.nativeElement.querySelectorAll(`[data-row-index="${next}"]`);
            [...rows].find((row) => row.closest('ngx-tilesmith-grid') === (event.currentTarget as HTMLElement).closest('ngx-tilesmith-grid'))?.focus();
        }
    }

    /** `null` keeps the rows out of reach when a click on them does nothing. */
    rowTabIndex(index: number): number | null {
        if (!this.rowsAreClickable()) return null;
        return index === this.activeRow() ? 0 : -1;
    }

    rowName(row: T): string {
        const label = this.rowLabel();
        if (label) return label(row);
        const columns = this.columns();
        const column = columns.find((candidate) => candidate.card === 'title') ?? columns[0];
        return String(column?.cell(row) ?? '');
    }

    withRowName(label: string, row: T): string {
        const name = this.rowName(row);
        return name ? `${label}: ${name}` : label;
    }

    /**
     * Handles both ends of the range together. The manual-clear flag makes an emptied range stick:
     * the `defaultStartDate` / `defaultEndDate` effect would otherwise restore the defaults at once.
     */
    updateDateRange(range: TilesmithDateRangeChangeEvent): void {
        const cleared = range.startDate === null && range.endDate === null;
        this.datesClearedManually.set(cleared);
        this.startDate.set(range.startDate);
        this.endDate.set(range.endDate);
        this.emitDateRangeChange();
    }

    /** Clears both ends, as the field's own clear button does. */
    clearDateRange(): void {
        this.updateDateRange({ startDate: null, endDate: null });
    }

    private emitDateRangeChange(): void {
        this.dateRange$.next({
            startDate: this.startDate(),
            endDate: this.endDate(),
        });
    }

    getActionIcon(action: TilesmithActionDefinition<T>, element: T): string {
        return typeof action.icon === 'function' ? action.icon(element) : action.icon;
    }

    getActionLabel(action: TilesmithActionDefinition<T>, element: T): string {
        return typeof action.label === 'function' ? action.label(element) : action.label;
    }

    getActionColor(action: TilesmithActionDefinition<T>, element: T): string | undefined {
        return typeof action.color === 'function' ? action.color(element) : action.color;
    }

    actionColor(action: TilesmithActionDefinition<T>, element: T): string | null {
        const color = this.getActionColor(action, element);
        return color ? (ACTION_COLORS[color] ?? color) : null;
    }

    getVisibleActions(element: T): TilesmithActionDefinition<T>[] {
        return (this.actions() || []).filter((action) => this.shouldShowAction(action, element));
    }

    getForcedButtonActions(element: T): TilesmithActionDefinition<T>[] {
        return this.getVisibleActions(element).filter((action) => action.forceStandalone === true);
    }

    getFlexibleActions(element: T): TilesmithActionDefinition<T>[] {
        return this.getVisibleActions(element).filter((action) => action.forceStandalone !== true);
    }

    shouldShowActionsAsButtons(element: T): boolean {
        const flexibleActions = this.getFlexibleActions(element);
        const forcedButtonActions = this.getForcedButtonActions(element);
        // A card has room for one button.
        const max = this.showsCards() ? 1 : this.maxActionButtons();
        return flexibleActions.length + forcedButtonActions.length <= max;
    }

    getButtonActions(element: T): TilesmithActionDefinition<T>[] {
        const forcedButtonActions = this.getForcedButtonActions(element);
        const flexibleActions = this.getFlexibleActions(element);

        if (this.shouldShowActionsAsButtons(element)) {
            return [...forcedButtonActions, ...flexibleActions];
        } else {
            return forcedButtonActions;
        }
    }

    getMenuActions(element: T): TilesmithActionDefinition<T>[] {
        const flexibleActions = this.getFlexibleActions(element);

        if (this.shouldShowActionsAsButtons(element)) {
            return [];
        } else {
            return flexibleActions;
        }
    }

    /**
     * `selectedFilter` and `filterChange` are strings while `TilesmithFilterOption.value` is `unknown`,
     * so the lookup reads the value through here to keep both sides comparable.
     */
    filterOptionValue = (option: TilesmithFilterOption): string => String(option.value ?? '');

    /** The caller's template for this column, or `null` to render plain text. */
    cellTemplate(column: TilesmithColumnDefinition<T>): TemplateRef<TilesmithCellContext<T>> | null {
        return this.cellTemplates().get(column.columnDef) ?? null;
    }

    /** Text a column's `cell()` produces, with the empty placeholder applied. */
    cellValue(column: TilesmithColumnDefinition<T>, element: T): string {
        const value = column.cell(element);
        return value === null || value === undefined || value === ''
            ? this.emptyValuePlaceholder()
            : value;
    }

    cellContext(column: TilesmithColumnDefinition<T>, element: T): TilesmithCellContext<T> {
        return {
            $implicit: element,
            row: element,
            value: this.cellValue(column, element),
            columnDef: column.columnDef,
        };
    }

    isExpanded(row: T): boolean {
        return this.expandedRows().has(row);
    }

    toggleDetail(row: T): void {
        this.expandedRows.update((rows) => {
            const next = new Set(rows);
            if (!next.delete(row)) next.add(row);
            return next;
        });
    }

    detailToggleLabel(row: T): string {
        return this.detailLabel()?.(row) ?? this.withRowName(this.mergedLabels().toggleDetailsLabel, row);
    }

    /** Template of the detail row, with the row as context. */
    detailTemplate(): TemplateRef<TilesmithDetailContext<T>> | null {
        return this.detailDef()?.template ?? null;
    }

    detailContext(row: T): TilesmithDetailContext<T> {
        return { $implicit: row, row };
    }

    trackByColumnDef(_index: number, column: TilesmithColumnDefinition<T>): string {
        return column.columnDef;
    }

    trackByActionId(index: number, action: TilesmithActionDefinition<T>): unknown {
        return action.id || index;
    }

    /** By identity, not by count: rows selected in a previous `data` must not pass for the current ones. */
    isAllSelected(): boolean {
        const rows = this.currentData();
        return rows.length > 0 && rows.every((row) => this.selection().isSelected(row));
    }

    toggleAllRows(): void {
        if (this.isAllSelected()) {
            // Not `clear()`: with `rowId`, the rows of other pages stay selected.
            this.selection().deselect(...this.currentData());
        } else {
            this.selection().select(...this.currentData());
        }
        this.emitSelectionChange();
    }

    toggleRowSelection(row: T): void {
        this.selection().toggle(row);
        this.emitSelectionChange();
    }

    /** New rows are shown: forgets the selected and opened ones that are gone, so that an action never hits an unseen row. */
    private followRows(rows: T[]): void {
        const id = this.rowId();
        this.expandedRows.set(new Set(carryOver([...this.expandedRows()], rows, id)));

        const selection = this.selection();
        const before = selection.selected;
        const after = carryOver(before, rows, id, id !== undefined);
        if (after.length === before.length && after.every((row, index) => row === before[index])) return;
        selection.setSelection(...after);
        if (after.length !== before.length) this.emitSelectionChange();
    }

    private emitSelectionChange(): void {
        this.selectionChange.emit(this.selection().selected);
    }

    getSelectedRows(): T[] {
        return this.selection().selected;
    }

    clearSelection(): void {
        this.selection().clear();
        this.emitSelectionChange();
    }

    isFirstColumn(column: TilesmithColumnDefinition<T>): boolean {
        return this.reorderableColumns()[0]?.columnDef === column.columnDef;
    }

    drop(event: CdkDragDrop<TilesmithColumnDefinition<T>[]>) {
        if (this.isColumnResizing()) {
            return;
        }

        const currentColumns = [...this.reorderableColumns()];
        moveItemInArray(currentColumns, event.previousIndex, event.currentIndex);

        this.reorderableColumns.set(currentColumns);
        this.columnReorder.emit(currentColumns);
    }

    getCurrentColumnOrder(): TilesmithColumnDefinition<T>[] {
        return this.reorderableColumns();
    }

    /** Restores original column order, keeping each column's current (possibly resized) width. */
    resetColumnOrder(): void {
        const currentWidths = new Map(this.reorderableColumns().map((col) => [col.columnDef, col.width]));
        const restoredOrder = this.columns().map((col) => ({ ...col, width: currentWidths.get(col.columnDef) }));
        this.reorderableColumns.set(restoredOrder);
        this.columnReorder.emit(restoredOrder);
    }

    /** Restores the widths declared in `columns()`, keeping the current order. */
    resetColumnWidths(): void {
        const declared = new Map(this.columns().map((col) => [col.columnDef, col.width]));
        const resetColumns = this.reorderableColumns().map((col) => ({ ...col, width: declared.get(col.columnDef) }));
        this.reorderableColumns.set(resetColumns);
        this.columnReorder.emit(resetColumns);
    }

    /** Resets both order and widths back to the original `columns()` input in one call, surfaced in the toolbar. */
    resetColumns(): void {
        this.reorderableColumns.set([...this.columns()]);
        this.columnReorder.emit(this.reorderableColumns());
    }

    getColumnWidth(column: TilesmithColumnDefinition<T>): string {
        return column.width || 'auto';
    }

    /**
     * What one column adds to `tableMinWidth()`: its `px` width verbatim (as `getColumnWidth()` renders it),
     * nothing for `%` (it would force a scrollbar onto a fluid layout), or the `columnMinWidth()` floor.
     */
    private columnPxWidth(width: string | undefined): number {
        if (width?.endsWith('%')) {
            return 0;
        }
        if (width?.endsWith('px')) {
            const parsed = parseInt(width, 10);
            if (!Number.isNaN(parsed)) {
                return parsed;
            }
        }
        return this.columnMinWidth();
    }

    isAtMaxWidth(column: TilesmithColumnDefinition<T>): boolean {
        if (!column.width || !column.width.endsWith('px')) return false;
        const width = parseInt(column.width, 10);
        const maxAllowed = this.maxColumnWidth;
        return width >= maxAllowed - 10;
    }

    startResize(event: PointerEvent, columnDef: string): void {
        if (!this.enableColumnResizing() || event.button !== 0) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();

        this.isResizing = true;
        this.isColumnResizing.set(true);
        this.resizingColumn = columnDef;
        this.startX = event.clientX;

        const headerCell = event.target as HTMLElement;
        const thElement = headerCell.closest('th') as HTMLElement;
        if (thElement) {
            this.startWidth = thElement.offsetWidth;
        }

        this.document.addEventListener('pointermove', this.boundOnPointerMove);
        this.document.addEventListener('pointerup', this.boundOnPointerUp);
        this.document.addEventListener('pointercancel', this.boundOnPointerUp);

        this.document.body.style.userSelect = 'none';
        this.document.body.style.cursor = 'col-resize';

        const tableContainer = this.host.nativeElement.querySelector('.ngx-tilesmith-table-container');
        if (tableContainer) {
            tableContainer.classList.add('resizing');
        }
    }

    private onPointerMove(event: PointerEvent): void {
        if (!this.isResizing || !this.resizingColumn) return;

        event.preventDefault();
        const deltaX = event.clientX - this.startX;
        const proposedWidth = this.startWidth + deltaX;

        const minWidth = this.resizeFloorWidth;
        const maxWidth = this.maxColumnWidth;

        const newWidth = Math.max(minWidth, Math.min(maxWidth, proposedWidth));

        const updatedColumns = this.reorderableColumns().map((col) => {
            if (col.columnDef === this.resizingColumn) {
                return { ...col, width: `${newWidth}px` };
            }
            return col;
        });

        this.reorderableColumns.set(updatedColumns);
    }

    private stopListeningToPointer(): void {
        this.document.removeEventListener('pointermove', this.boundOnPointerMove);
        this.document.removeEventListener('pointerup', this.boundOnPointerUp);
        this.document.removeEventListener('pointercancel', this.boundOnPointerUp);
    }

    private onPointerUp(): void {
        if (!this.isResizing) return;

        this.isResizing = false;
        this.isColumnResizing.set(false);
        this.resizingColumn = null;

        this.stopListeningToPointer();

        this.document.body.style.userSelect = '';
        this.document.body.style.cursor = '';

        const tableContainer = this.host.nativeElement.querySelector('.ngx-tilesmith-table-container');
        if (tableContainer) {
            tableContainer.classList.remove('resizing');
        }

        this.columnReorder.emit(this.reorderableColumns());
    }
}
