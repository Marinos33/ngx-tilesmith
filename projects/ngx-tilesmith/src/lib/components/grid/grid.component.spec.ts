import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithActionDefinition, TilesmithColumnDefinition } from './grid.model';
import { TilesmithGridComponent } from './grid.component';
import { TilesmithCellDefDirective } from './grid-cell-def.directive';
import { sortRows, textCollator } from './grid-sort';
import { TilesmithDetailDefDirective } from './grid-detail-def.directive';
import { of } from 'rxjs';

interface Row {
    id: number;
    name: string;
}

const COLUMNS: TilesmithColumnDefinition<Row>[] = [
    { columnDef: 'id', header: 'ID', cell: (r) => String(r.id) },
    { columnDef: 'name', header: 'Name', cell: (r) => r.name },
    { columnDef: 'status', header: 'Status', cell: () => 'ok' },
];

const DATA: Row[] = [
    { id: 1, name: 'Alpha' },
    { id: 2, name: 'Beta' },
];

const ACTIONS: TilesmithActionDefinition<Row>[] = [
    { id: 'edit', icon: 'edit', label: 'Edit', action: () => undefined },
];

/** The checkbox column's fixed width, mirrored from the component's SELECTION_COLUMN_WIDTH. */
const SELECTION_WIDTH = 44;

describe('TilesmithGridComponent', () => {
    let fixture: ComponentFixture<TilesmithGridComponent<Row>>;
    let component: TilesmithGridComponent<Row>;

    /** Total min-width in px, as a number, so expectations read as arithmetic. */
    function minWidthPx(): number {
        return parseInt(component.tableMinWidth(), 10);
    }

    function setColumns(columns: TilesmithColumnDefinition<Row>[]): void {
        fixture.componentRef.setInput('columns', columns);
        fixture.detectChanges();
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TilesmithGridComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TilesmithGridComponent<Row>);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('data', DATA);
        fixture.componentRef.setInput('totalItemsCount', DATA.length);
        fixture.componentRef.setInput('columns', COLUMNS);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('tableMinWidth', () => {
        it('sums the columnMinWidth floor for columns with no declared width', () => {
            expect(component.tableMinWidth()).toBe(`${3 * 120}px`);
        });

        it('follows a custom columnMinWidth', () => {
            fixture.componentRef.setInput('columnMinWidth', 200);
            fixture.detectChanges();

            expect(component.tableMinWidth()).toBe(`${3 * 200}px`);
        });

        it('uses a declared px width instead of the floor', () => {
            setColumns([
                { ...COLUMNS[0], width: '300px' },
                COLUMNS[1],
                COLUMNS[2],
            ]);

            expect(minWidthPx()).toBe(300 + 120 + 120);
        });

        it('counts a percentage width as nothing, so a fluid layout keeps fitting', () => {
            setColumns([
                { ...COLUMNS[0], width: '50%' },
                { ...COLUMNS[1], width: '50%' },
                { ...COLUMNS[2], width: '100px' },
            ]);

            expect(minWidthPx()).toBe(100);
        });

        it('falls back to the floor for a malformed width rather than emitting NaN', () => {
            setColumns([{ ...COLUMNS[0], width: 'abcpx' }, COLUMNS[1], COLUMNS[2]]);

            expect(component.tableMinWidth()).toBe(`${3 * 120}px`);
            expect(component.tableMinWidth()).not.toContain('NaN');
        });

        it('counts a narrow declared width verbatim, matching what is rendered', () => {
            setColumns([{ ...COLUMNS[0], width: '10px' }, COLUMNS[1], COLUMNS[2]]);

            expect(component.getColumnWidth(component.reorderableColumns()[0])).toBe('10px');
            expect(minWidthPx()).toBe(10 + 120 + 120);
        });

        it('adds the checkbox column only when selection is shown', () => {
            const withoutSelection = minWidthPx();
            fixture.componentRef.setInput('showSelectionColumn', true);
            fixture.detectChanges();

            expect(minWidthPx()).toBe(withoutSelection + SELECTION_WIDTH);
        });

        it('adds the actions column only when there are actions', () => {
            const withoutActions = minWidthPx();
            fixture.componentRef.setInput('actions', ACTIONS);
            fixture.detectChanges();

            expect(minWidthPx()).toBe(withoutActions + 120);
        });

        it('counts a declared actionsColumnWidth', () => {
            fixture.componentRef.setInput('actions', ACTIONS);
            fixture.componentRef.setInput('actionsColumnWidth', '90px');
            fixture.detectChanges();

            expect(minWidthPx()).toBe(3 * 120 + 90);
        });

        it('tracks a reorder without changing the total', () => {
            const before = minWidthPx();
            component.reorderableColumns.set([COLUMNS[2], COLUMNS[0], COLUMNS[1]]);

            expect(minWidthPx()).toBe(before);
        });

        it('reflects resetColumnWidths going back to the floor of a resized column', () => {
            component.reorderableColumns.update(([first, ...others]) => [{ ...first, width: '400px' }, ...others]);
            expect(minWidthPx()).toBe(400 + 120 + 120);

            component.resetColumnWidths();

            expect(minWidthPx()).toBe(3 * 120);
        });

        it('is bound to the table element as its min-width', () => {
            const table = fixture.nativeElement.querySelector('.ngx-tilesmith-table') as HTMLElement;

            expect(table.style.minWidth).toBe(component.tableMinWidth());
        });
    });

    describe('disabled actions', () => {
        let ran: Row[];

        function rowButtons(): HTMLButtonElement[] {
            return Array.from(fixture.nativeElement.querySelectorAll('.ngx-tilesmith-row-action-btn'));
        }

        beforeEach(() => {
            ran = [];
            fixture.componentRef.setInput('actions', [
                {
                    id: 'delete',
                    icon: 'delete',
                    label: 'Delete',
                    action: (r: Row) => ran.push(r),
                    disabled: (r: Row) => r.id === 1,
                    disabledTooltip: (r: Row) => `In use: ${r.name}`,
                },
            ] as TilesmithActionDefinition<Row>[]);
            fixture.detectChanges();
        });

        it('disables the button of the rows the predicate flags, and only those', () => {
            const [first, second] = rowButtons();

            expect(first.disabled).toBeTrue();
            expect(second.disabled).toBeFalse();
        });

        it('never runs the action of a disabled row', () => {
            component.executeAction(component.actions()![0], DATA[0]);
            component.executeAction(component.actions()![0], DATA[1]);

            expect(ran).toEqual([DATA[1]]);
        });

        it('uses the reason as tooltip when disabled and the label otherwise', () => {
            const action = component.actions()![0];

            expect(component.getActionTooltip(action, DATA[0])).toBe('In use: Alpha');
            expect(component.getActionTooltip(action, DATA[1])).toBe('Delete');
        });

        it('keeps an action without predicate enabled', () => {
            fixture.componentRef.setInput('actions', ACTIONS);
            fixture.detectChanges();

            expect(rowButtons().every((b) => !b.disabled)).toBeTrue();
        });
    });

    describe('resize cap', () => {
        it('stays flat on a narrow host instead of tracking the wrapper width', () => {
            fixture.nativeElement.style.width = '600px';
            setColumns([{ ...COLUMNS[0], width: '790px' }, COLUMNS[1], COLUMNS[2]]);

            expect(component.isAtMaxWidth(component.reorderableColumns()[0])).toBe(true);

            setColumns([{ ...COLUMNS[0], width: '400px' }, COLUMNS[1], COLUMNS[2]]);

            expect(component.isAtMaxWidth(component.reorderableColumns()[0])).toBe(false);
        });
    });

    describe('scroll region', () => {
        it('is a keyboard tab stop with an accessible name, so off-screen columns are reachable', () => {
            const wrapper = fixture.nativeElement.querySelector('.ngx-tilesmith-table-wrapper') as HTMLElement;

            expect(wrapper.getAttribute('tabindex')).toBe('0');
            expect(wrapper.getAttribute('role')).toBe('region');
            expect(wrapper.getAttribute('aria-label')).toBe('Table, scrollable');
        });

        it('takes its label from labels(), like every other string in the grid', () => {
            fixture.componentRef.setInput('labels', { tableScrollRegionLabel: 'Tableau defilant' });
            fixture.detectChanges();
            const wrapper = fixture.nativeElement.querySelector('.ngx-tilesmith-table-wrapper') as HTMLElement;

            expect(wrapper.getAttribute('aria-label')).toBe('Tableau defilant');
        });
    });

    describe('infinite scroll', () => {
        function scrollToBottom(): void {
            const wrapper = fixture.nativeElement.querySelector('.ngx-tilesmith-table-wrapper') as HTMLElement;
            wrapper.style.height = '100px';
            wrapper.style.flex = 'none';
            wrapper.scrollTop = wrapper.scrollHeight;
            wrapper.dispatchEvent(new Event('scroll'));
        }

        it('emits scrollReachedBottom when hasNext and scrolled to the bottom', () => {
            fixture.componentRef.setInput('data', Array.from({ length: 40 }, (_, i) => ({ id: i, name: `n${i}` })));
            fixture.componentRef.setInput('hasNext', true);
            fixture.detectChanges();
            let count = 0;
            component.scrollReachedBottom.subscribe(() => count++);

            scrollToBottom();

            expect(count).toBe(1);
        });

        it('does not emit when hasNext is false (default)', () => {
            fixture.componentRef.setInput('data', Array.from({ length: 40 }, (_, i) => ({ id: i, name: `n${i}` })));
            fixture.detectChanges();
            let count = 0;
            component.scrollReachedBottom.subscribe(() => count++);

            scrollToBottom();

            expect(count).toBe(0);
        });

        describe('while a page is already loading', () => {
            const rows = (length: number): Row[] => Array.from({ length }, (_, i) => ({ id: i, name: `n${i}` }));
            let count: number;

            beforeEach(() => {
                fixture.componentRef.setInput('data', rows(40));
                fixture.componentRef.setInput('hasNext', true);
                fixture.componentRef.setInput('isLoading', true);
                fixture.detectChanges();
                count = 0;
                component.scrollReachedBottom.subscribe(() => count++);
                scrollToBottom();
            });

            it('does not emit', () => {
                expect(count).toBe(0);
            });

            it('emits once the load ends if the table is still at its bottom, so the reach is not lost', async () => {
                fixture.componentRef.setInput('isLoading', false);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(count).toBe(1);
            });

            it('does not emit at the end of the load when the new rows moved the bottom away', async () => {
                fixture.componentRef.setInput('data', rows(80));
                fixture.componentRef.setInput('isLoading', false);
                fixture.detectChanges();
                await fixture.whenStable();

                expect(count).toBe(0);
            });
        });
    });

    describe('default filter', () => {
        it('carries an option without value as the empty string, not as the text "null"', () => {
            expect(component.filterOptionValue({ value: null, label: 'All' })).toBe('');
        });

        it('lets the user pick an option whose value is empty while a default exists', () => {
            const options = [
                { value: '', label: 'All' },
                { value: 'open', label: 'Open' },
            ];
            fixture.componentRef.setInput('filterOptions', options);
            fixture.componentRef.setInput('defaultFilterOption', options[1]);
            fixture.detectChanges();
            expect(component.selectedFilter()).toBe('open');

            component.updateSelectedFilter('');
            fixture.detectChanges();

            expect(component.selectedFilter()).toBe('');
        });
    });

    describe('row click', () => {
        const rows = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('tbody tr[data-row-index]'));
        const press = (target: HTMLElement, key: string): boolean =>
            target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

        it('leaves the rows inert while nothing listens', () => {
            expect(rows().map((row) => row.getAttribute('tabindex'))).toEqual([null, null]);
            expect(fixture.nativeElement.querySelector('.ngx-tilesmith-clickable-row')).toBeNull();
        });

        it('is reachable from the keyboard: one tab stop, arrows between rows, Enter to open', () => {
            const clicked: Row[] = [];
            const subscription = component.rowClick.subscribe((row) => clicked.push(row));
            fixture.detectChanges();
            document.body.appendChild(fixture.nativeElement);
            expect(rows().map((row) => row.getAttribute('tabindex'))).toEqual(['0', '-1']);

            rows()[0].focus();
            press(rows()[0], 'ArrowDown');
            fixture.detectChanges();
            expect(document.activeElement).toBe(rows()[1]);
            expect(rows().map((row) => row.getAttribute('tabindex'))).toEqual(['-1', '0']);

            press(rows()[1], 'Enter');
            press(rows()[1].querySelector('td')!, 'Enter');
            expect(clicked).toEqual([DATA[1]]);

            subscription.unsubscribe();
            fixture.detectChanges();
            expect(rows()[0].getAttribute('tabindex')).toBeNull();
        });

        it('does not emit rowClick for a click inside the actions cell', () => {
            fixture.componentRef.setInput('actions', ACTIONS);
            fixture.detectChanges();
            let clicks = 0;
            component.rowClick.subscribe(() => clicks++);

            (fixture.nativeElement.querySelector('td.ngx-tilesmith-action-buttons') as HTMLElement).click();

            expect(clicks).toBe(0);
        });
    });

    describe('selection', () => {
        it('emits selectionChange when refresh clears the selection', () => {
            const emitted: Row[][] = [];
            component.selectionChange.subscribe((rows) => emitted.push(rows));
            component.toggleRowSelection(DATA[0]);

            component.onRefreshClick();

            expect(emitted.at(-1)).toEqual([]);
        });

        it('does not report every row selected when the selection belongs to a previous data set', () => {
            component.toggleAllRows();

            fixture.componentRef.setInput('data', [
                { id: 3, name: 'Gamma' },
                { id: 4, name: 'Delta' },
            ]);
            fixture.detectChanges();

            expect(component.isAllSelected()).toBeFalse();
        });

        it('shows a selection changed from outside in the row checkboxes', () => {
            fixture.componentRef.setInput('showSelectionColumn', true);
            fixture.detectChanges();
            const boxes = (): HTMLInputElement[] =>
                Array.from(fixture.nativeElement.querySelectorAll('td.ngx-tilesmith-checkbox-column input[type="checkbox"]'));

            component.toggleAllRows();
            fixture.detectChanges();
            expect(boxes().map((box) => box.checked)).toEqual([true, true]);

            component.clearSelection();
            fixture.detectChanges();
            expect(boxes().map((box) => box.checked)).toEqual([false, false]);
        });
    });

    describe('default dates', () => {
        it('leaves the end date empty when a start date is picked after a manual clear', () => {
            fixture.componentRef.setInput('defaultStartDate', new Date(2026, 0, 1));
            fixture.componentRef.setInput('defaultEndDate', new Date(2026, 0, 31));
            fixture.detectChanges();
            component.clearDateRange();
            fixture.detectChanges();

            component.updateDateRange({ startDate: new Date(2026, 1, 1), endDate: null });
            fixture.detectChanges();

            expect(component.endDate()).toBeNull();
        });
    });

    describe('detail row', () => {
        @Component({
            imports: [TilesmithGridComponent, TilesmithDetailDefDirective],
            template: `
                <ngx-tilesmith-grid
                    [data]="rows()"
                    [columns]="columns"
                    [totalItemsCount]="rows().length"
                    [detailLabel]="label"
                >
                    <ng-template ngxTilesmithDetailDef [ngxTilesmithDetailDefFor]="rows()" let-row>
                        <span class="detail-probe">Detail of {{ row.name }}</span>
                    </ng-template>
                </ngx-tilesmith-grid>
            `,
        })
        class DetailHostComponent {
            rows = signal(DATA);
            columns = COLUMNS;
            label = (row: Row) => `Open ${row.name}`;
        }

        let host: ComponentFixture<DetailHostComponent>;
        let grid: TilesmithGridComponent<Row>;

        const el = (): HTMLElement => host.nativeElement;
        const toggles = (): HTMLButtonElement[] => Array.from(el().querySelectorAll('.ngx-tilesmith-expand-btn'));
        const probes = (): string[] =>
            Array.from(el().querySelectorAll('.detail-probe')).map((e) => e.textContent?.trim() ?? '');

        beforeEach(() => {
            host = TestBed.createComponent(DetailHostComponent);
            host.detectChanges();
            grid = host.debugElement.children[0].componentInstance;
        });

        it('adds an expand column in front of the data columns when a detail template is projected', () => {
            expect(grid.hasDetail()).toBeTrue();
            expect(grid.displayedColumns()[0]).toBe('expand');
            expect(toggles().length).toBe(DATA.length);
        });

        it('counts the expand column into the min-width', () => {
            expect(parseInt(grid.tableMinWidth(), 10)).toBe(3 * 120 + 48);
        });

        it('renders no detail until a row is opened, then renders it for that row only', () => {
            expect(probes()).toEqual([]);

            toggles()[1].click();
            host.detectChanges();

            expect(probes()).toEqual(['Detail of Beta']);
            expect(toggles()[1].getAttribute('aria-expanded')).toBe('true');
            expect(toggles()[0].getAttribute('aria-expanded')).toBe('false');
        });

        it('closes an opened row on a second click and allows several rows open at once', () => {
            toggles()[0].click();
            toggles()[1].click();
            host.detectChanges();
            expect(probes()).toEqual(['Detail of Alpha', 'Detail of Beta']);

            toggles()[0].click();
            host.detectChanges();
            expect(probes()).toEqual(['Detail of Beta']);
        });

        it('names the toggle with detailLabel', () => {
            expect(toggles()[0].getAttribute('aria-label')).toBe('Open Alpha');
        });

        it('does not emit rowClick when the expand button is used', () => {
            let clicks = 0;
            grid.rowClick.subscribe(() => clicks++);

            toggles()[0].click();

            expect(clicks).toBe(0);
        });

        it('closes every row when the data is replaced', () => {
            toggles()[0].click();
            host.detectChanges();
            expect(probes().length).toBe(1);

            host.componentInstance.rows.set(DATA.map((row) => ({ ...row })));
            host.detectChanges();

            expect(probes()).toEqual([]);
        });
    });

    it('has no expand column and no detail row without a detail template', () => {
        expect(component.hasDetail()).toBeFalse();
        expect(component.displayedColumns()).not.toContain('expand');
        expect(fixture.nativeElement.querySelector('.ngx-tilesmith-detail-row')).toBeNull();
    });
});

describe('TilesmithGridComponent accessibility and teardown', () => {
    function create(inputs: Record<string, unknown> = {}): ComponentFixture<TilesmithGridComponent<Row>> {
        TestBed.configureTestingModule({ imports: [TilesmithGridComponent] });
        const fixture = TestBed.createComponent(TilesmithGridComponent<Row>);
        const all = { data: DATA, totalItemsCount: DATA.length, columns: COLUMNS, ...inputs };
        for (const [key, value] of Object.entries(all)) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    it('names the selection checkboxes from labels()', () => {
        const labels = { selectAllAriaLabel: 'Tout cocher', selectRowAriaLabel: 'Cocher la ligne' };
        const el: HTMLElement = create({ showSelectionColumn: true, labels }).nativeElement;

        const names = Array.from(el.querySelectorAll('.ngx-tilesmith-check input')).map((i) => i.getAttribute('aria-label'));
        expect(names).toEqual(['Tout cocher', 'Cocher la ligne: 1', 'Cocher la ligne: 2']);
    });

    it('names the row in its buttons, from rowLabel when there is one', () => {
        const actions: TilesmithActionDefinition<Row>[] = [
            { icon: 'edit', label: 'Edit', action: () => undefined, forceStandalone: true },
            { icon: 'delete', label: 'Delete', action: () => undefined },
        ];
        const el: HTMLElement = create({ actions, maxActionButtons: 0, rowLabel: (row: Row) => row.name }).nativeElement;

        const names = Array.from(el.querySelectorAll('.ngx-tilesmith-row-action-btn')).map((b) => b.getAttribute('aria-label'));
        expect(names).toEqual(['Edit: Alpha', 'More actions: Alpha', 'Edit: Beta', 'More actions: Beta']);
    });

    it('waits for the first page before saying there is no data', () => {
        const fixture = create({ data: [], isLoading: true });
        const el: HTMLElement = fixture.nativeElement;
        expect(el.querySelector('ngx-tilesmith-empty-state')).toBeNull();
        expect(el.querySelector('ngx-tilesmith-skeleton')).not.toBeNull();

        fixture.componentRef.setInput('isLoading', false);
        fixture.detectChanges();
        expect(el.querySelector('ngx-tilesmith-empty-state')).not.toBeNull();
        expect(el.querySelector('ngx-tilesmith-skeleton')).toBeNull();
    });

    it('resizes a column with any pointer, and stops when the browser takes the gesture over', () => {
        const fixture = create();
        const handle = (): HTMLElement => fixture.nativeElement.querySelector('.ngx-tilesmith-resize-handle');
        const width = (): number => parseInt(fixture.componentInstance.reorderableColumns()[0].width ?? '0', 10);
        const send = (target: EventTarget, type: string, clientX: number): boolean =>
            target.dispatchEvent(new PointerEvent(type, { clientX, bubbles: true, cancelable: true, pointerType: 'touch' }));

        const before = (handle().closest('th') as HTMLElement).offsetWidth;
        send(handle(), 'pointerdown', 100);
        send(document, 'pointermove', 140);
        expect(width()).toBe(before + 40);

        send(document, 'pointercancel', 140);
        send(document, 'pointermove', 300);
        expect(width()).toBe(before + 40);
    });

    it('formats the numbers of the paginator', () => {
        const el: HTMLElement = create({ totalItemsCount: 12345 }).nativeElement;
        expect(el.querySelector('.pg-range')?.textContent).toContain('12,345');
    });

    it('resolves a color function for the actions collapsed into the menu', () => {
        const actions: TilesmithActionDefinition<Row>[] = [
            { icon: 'edit', label: 'Edit', action: () => undefined, color: (row) => (row.id === 1 ? 'rgb(1, 2, 3)' : '') },
        ];
        const el: HTMLElement = create({ actions, maxActionButtons: 0 }).nativeElement;
        el.querySelector<HTMLButtonElement>('.ngx-tilesmith-more-actions-btn')?.click();

        const icon = document.querySelector<HTMLElement>('ngx-tilesmith-menu ngx-tilesmith-icon');
        expect(icon?.style.color).toBe('rgb(1, 2, 3)');
    });

    it('does not emit the default sort once destroyed', () => {
        jasmine.clock().install();
        const warn = spyOn(console, 'warn');
        try {
            const fixture = create({ defaultSortColumn: 'id' });
            fixture.destroy();
            jasmine.clock().tick(1);
            expect(warn).not.toHaveBeenCalled();
        } finally {
            jasmine.clock().uninstall();
        }
    });
});

describe('TilesmithGridComponent sorting, pages and selection', () => {
    const ROWS = [
        { id: 1, name: 'b', amount: '10' },
        { id: 2, name: 'c', amount: '9' },
        { id: 3, name: 'a', amount: null },
    ];
    let fixture: ComponentFixture<TilesmithGridComponent<(typeof ROWS)[number]>>;

    const el = (): HTMLElement => fixture.nativeElement;
    const names = (): string[] => Array.from(el().querySelectorAll('td.cdk-column-name')).map((cell) => cell.textContent!.trim());
    const header = (name: string): HTMLElement => el().querySelector(`th.cdk-column-${name}`)!;
    const pageButton = (name: string): HTMLButtonElement => el().querySelector(`[aria-label="${name}"]`)!;
    const range = (): string => el().querySelector('.pg-range')!.textContent!.trim();

    async function click(target: HTMLElement): Promise<void> {
        target.click();
        await fixture.whenStable();
    }

    async function setup(inputs: Record<string, unknown> = {}): Promise<void> {
        TestBed.configureTestingModule({ imports: [TilesmithGridComponent] });
        fixture = TestBed.createComponent(TilesmithGridComponent<(typeof ROWS)[number]>);
        const columns = ['name', 'amount'].map((columnDef) => ({
            columnDef,
            header: columnDef,
            cell: (row: Record<string, unknown>) => String(row[columnDef]),
            sortable: true,
        }));
        const all = { data: ROWS, columns, totalItemsCount: 60, defaultPageSize: 25, ...inputs };
        for (const [key, value] of Object.entries(all)) fixture.componentRef.setInput(key, value);
        await fixture.whenStable();
    }

    it('sorts up, then down, then not at all, and reports each step', async () => {
        await setup();
        const sorts: unknown[] = [];
        fixture.componentInstance.sortChange.subscribe((sort) => sorts.push(sort));
        const seen: string[][] = [];
        for (let step = 0; step < 3; step++) {
            await click(header('name').querySelector('button')!);
            seen.push([header('name').getAttribute('aria-sort')!, ...names()]);
        }

        expect(seen).toEqual([
            ['ascending', 'a', 'b', 'c'],
            ['descending', 'c', 'b', 'a'],
            ['none', 'b', 'c', 'a'],
        ]);
        expect(sorts).toEqual(['asc', 'desc', ''].map((direction) => ({ active: 'name', direction })));
    });

    it('sorts numeric texts as numbers, with missing values first', async () => {
        await setup({ defaultSortColumn: 'amount' });

        expect(names()).toEqual(['a', 'c', 'b']);
    });

    it('moves through the pages and goes back to the first one on a sort', async () => {
        await setup();
        const pages: unknown[] = [];
        fixture.componentInstance.pageChange.subscribe((page) => pages.push(page));
        expect(range()).toBe('1 – 25 of 60');
        expect(pageButton('Previous page').disabled).toBeTrue();

        await click(pageButton('Next page'));
        await click(pageButton('Last page'));
        expect(range()).toBe('51 – 60 of 60');
        expect(pageButton('Next page').disabled).toBeTrue();
        expect(pages).toEqual([{ pageIndex: 1, pageSize: 25 }, { pageIndex: 2, pageSize: 25 }]);

        await click(header('name').querySelector('button')!);
        expect(range()).toBe('1 – 25 of 60');
    });

    it('keeps the first row shown when the page size changes', async () => {
        await setup({ defaultPageSize: 10 });
        const pages: unknown[] = [];
        fixture.componentInstance.pageChange.subscribe((page) => pages.push(page));
        await click(pageButton('Last page'));
        const size = el().querySelector<HTMLSelectElement>('.pg-select select')!;
        size.value = '25';
        size.dispatchEvent(new Event('change'));
        await fixture.whenStable();

        expect(pages.at(-1)).toEqual({ pageIndex: 2, pageSize: 25 });
        expect(range()).toBe('51 – 60 of 60');
    });

    it('offers a page size that is not in the list, and says so when there is nothing', async () => {
        await setup({ defaultPageSize: 7, totalItemsCount: 0, data: [], labels: { rangeLabel: '{start}-{end} sur {total}' } });

        const sizes = Array.from(el().querySelectorAll('.pg-select option')).map((option) => option.textContent!.trim());
        expect(sizes).toEqual(['7', '10', '25', '50', '100']);
        expect(range()).toBe('0-0 sur 0');
        expect(pageButton('Next page').disabled).toBeTrue();
    });

    it('marks the selected rows without reporting a click on the row', async () => {
        await setup({ showSelectionColumn: true });
        let rowClicks = 0;
        fixture.componentInstance.rowClick.subscribe(() => rowClicks++);
        const boxes = (): HTMLInputElement[] => Array.from(el().querySelectorAll('.ngx-tilesmith-check input'));
        const selected = (): number => el().querySelectorAll('.ngx-tilesmith-row-selected').length;

        await click(boxes()[1]);
        expect([selected(), boxes()[0].indeterminate, rowClicks]).toEqual([1, true, 0]);

        await click(boxes()[0]);
        expect([selected(), boxes()[0].checked]).toEqual([3, true]);

        await click(boxes()[0]);
        expect(selected()).toBe(0);
    });

    it('leaves select-all unticked when there is no row to select', async () => {
        await setup({ showSelectionColumn: true, data: [] });
        const box = el().querySelector<HTMLInputElement>('.ngx-tilesmith-check input')!;
        await click(box);

        expect(box.checked).toBeFalse();
    });
});

describe('TilesmithGridComponent columns from the keyboard', () => {
    function create(): ComponentFixture<TilesmithGridComponent<Row>> {
        TestBed.configureTestingModule({
            providers: [{ provide: BreakpointObserver, useValue: { observe: () => of({ matches: false, breakpoints: {} }) } }],
        });
        const fixture = TestBed.createComponent(TilesmithGridComponent<Row>);
        for (const [key, value] of Object.entries({ data: DATA, columns: COLUMNS, totalItemsCount: 2 })) fixture.componentRef.setInput(key, value);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
        return fixture;
    }
    const headers = (fixture: ComponentFixture<unknown>) =>
        Array.from(fixture.nativeElement.querySelectorAll('th[aria-keyshortcuts]') as HTMLElement[]);
    const names = (fixture: ComponentFixture<unknown>) => headers(fixture).map((th) => th.textContent?.trim());
    const press = (target: HTMLElement, init: KeyboardEventInit) =>
        target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));

    it('moves the focused column with Shift + arrow, says so, and stops at the ends', async () => {
        const fixture = create();
        press(headers(fixture)[0], { key: 'ArrowLeft', shiftKey: true });
        fixture.detectChanges();
        expect(names(fixture)).toEqual(['ID', 'Name', 'Status']);

        press(headers(fixture)[0], { key: 'ArrowRight', shiftKey: true });
        await fixture.whenStable();
        fixture.detectChanges();
        expect(names(fixture)).toEqual(['Name', 'ID', 'Status']);
        expect(document.activeElement?.closest('th')?.textContent?.trim()).toBe('ID');
        const spoken = Array.from(fixture.nativeElement.querySelectorAll('[aria-live]') as HTMLElement[]).map((region) => region.textContent);
        expect(spoken.some((text) => text?.includes('ID'))).toBeTrue();
        fixture.nativeElement.remove();
    });

    it('resizes it with Alt + arrow, unless resizing is off', () => {
        const fixture = create();
        const widths: (string | undefined)[] = [];
        fixture.componentInstance.columnReorder.subscribe((columns) => widths.push(columns[0].width));
        press(headers(fixture)[0], { key: 'ArrowRight', altKey: true });
        expect(widths.length).toBe(1);
        expect(widths[0]).toMatch(/^\d+px$/);

        fixture.componentRef.setInput('enableColumnResizing', false);
        fixture.detectChanges();
        press(headers(fixture)[0], { key: 'ArrowRight', altKey: true });
        expect(widths.length).toBe(1);
        fixture.nativeElement.remove();
    });
});

describe('TilesmithGridComponent cards on mobile', () => {
    function create(inputs: Record<string, unknown> = {}): ComponentFixture<TilesmithGridComponent<Row>> {
        TestBed.configureTestingModule({
            providers: [{ provide: BreakpointObserver, useValue: { observe: () => of({ matches: true, breakpoints: {} }) } }],
        });
        const fixture = TestBed.createComponent(TilesmithGridComponent<Row>);
        for (const [key, value] of Object.entries({ data: DATA, columns: COLUMNS, totalItemsCount: 2, ...inputs })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    it('shows the first column as the title and the others with their header', () => {
        const fixture = create();
        const text = fixture.nativeElement.querySelector('.ngx-tilesmith-table-wrapper').textContent.replace(/\s+/g, '');
        expect(fixture.nativeElement.querySelector('table')).toBeNull();
        expect(text).toContain('NameAlpha');
        expect(text).toContain('Statusok');
    });

    it('leaves a hidden column out', () => {
        const columns = COLUMNS.map((column) => (column.columnDef === 'status' ? { ...column, card: 'hidden' as const } : column));
        expect(create({ columns }).nativeElement.textContent).not.toContain('Status');
    });

    it('keeps the table when asked to', () => {
        expect(create({ mobileLayout: 'table' }).nativeElement.querySelector('table')).not.toBeNull();
    });
});

@Component({
    imports: [TilesmithGridComponent, TilesmithCellDefDirective],
    template: `
        <ngx-tilesmith-grid [data]="rows" [columns]="columns" [totalItemsCount]="1" mobileLayout="table" (rowClick)="clicked($event)">
            <ng-template ngxTilesmithCellDef="name"><a class="link" href="#x" (click)="$event.preventDefault()">x</a><input class="field" /><i class="plain">y</i></ng-template>
        </ngx-tilesmith-grid>
    `,
})
class RowControlsHostComponent {
    readonly rows = [DATA[0]];
    readonly columns = COLUMNS;
    readonly clicked = jasmine.createSpy('rowClick');
}

describe('TilesmithGridComponent when the rows change', () => {
    let fixture: ComponentFixture<TilesmithGridComponent<Row>>;
    let component: TilesmithGridComponent<Row>;
    let selections: number[][];

    function show(data: Row[]): void {
        fixture.componentRef.setInput('data', data);
        fixture.detectChanges();
    }
    const ids = (): number[] => component.getSelectedRows().map((row) => row.id);

    beforeEach(() => {
        fixture = TestBed.createComponent(TilesmithGridComponent<Row>);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('columns', COLUMNS);
        fixture.componentRef.setInput('totalItemsCount', 100);
        fixture.componentRef.setInput('mobileLayout', 'table');
        show(DATA);
        selections = [];
        component.selectionChange.subscribe((rows) => selections.push(rows.map((row) => row.id)));
    });

    it('forgets the selected rows that are gone, and says so', () => {
        component.toggleAllRows();
        show([{ id: 3, name: 'Gamma' }]);

        expect(ids()).toEqual([]);
        expect(selections).toEqual([[1, 2], []]);
    });

    it('keeps the selection when rows are only added', () => {
        component.toggleRowSelection(DATA[0]);
        show([...DATA, { id: 3, name: 'Gamma' }]);

        expect(ids()).toEqual([1]);
        expect(selections).toEqual([[1]]);
    });

    it('keeps it across pages with rowId, once per row, and unticks one page at a time', () => {
        fixture.componentRef.setInput('rowId', (row: Row) => row.id);
        component.toggleAllRows();
        show([{ id: 3, name: 'Gamma' }]);
        component.toggleAllRows();
        expect(ids()).toEqual([1, 2, 3]);

        const renamed = { id: 1, name: 'Alpha, renamed' };
        show([renamed]);
        expect(component.isAllSelected()).toBeTrue();
        expect(component.getSelectedRows()).toContain(renamed);

        component.toggleAllRows();
        expect(ids()).toEqual([2, 3]);
    });

    it('leaves the opened rows open when rows are added', () => {
        component.toggleDetail(DATA[0]);
        show([...DATA, { id: 3, name: 'Gamma' }]);
        expect(component.isExpanded(DATA[0])).toBeTrue();

        show([{ id: 3, name: 'Gamma' }]);
        expect(component.expandedRows().size).toBe(0);
    });

    it('goes back to the first page when a search, a filter or dates are reported', async () => {
        for (const change of [
            () => component.updateSearchTerm('a'),
            () => component.updateSelectedFilter('b'),
            () => component.updateDateRange({ startDate: new Date(2026, 0, 1), endDate: null }),
        ]) {
            component.pageIndex.set(2);
            change();
            await new Promise((resolve) => setTimeout(resolve, 320));
            expect(component.pageIndex()).toBe(0);
        }
    });

    it('asks for the next page once when the first one does not fill the grid', () => {
        let asked = 0;
        component.scrollReachedBottom.subscribe(() => asked++);
        fixture.nativeElement.style.height = '900px';
        fixture.componentRef.setInput('hasNext', true);
        fixture.detectChanges();
        fixture.componentRef.setInput('isLoading', true);
        fixture.detectChanges();
        // A failed load brings no row: asking again would never end.
        fixture.componentRef.setInput('isLoading', false);
        fixture.detectChanges();
        expect(asked).toBe(1);
    });

    it('does not load every page when the grid grows with its rows', () => {
        let asked = 0;
        component.scrollReachedBottom.subscribe(() => asked++);
        fixture.nativeElement.style.height = 'auto';
        fixture.componentRef.setInput('hasNext', true);
        fixture.detectChanges();
        expect(asked).toBe(0);
    });

    it('gives back the declared widths', () => {
        fixture.componentRef.setInput('columns', [{ ...COLUMNS[0], width: '80px' }, COLUMNS[1]]);
        fixture.detectChanges();
        component.reorderableColumns.update((columns) => columns.map((column) => ({ ...column, width: '300px' })));
        component.resetColumnWidths();
        expect(component.reorderableColumns().map((column) => column.width)).toEqual(['80px', undefined]);
    });

    it('does not take a click on a link or a field for a click on the row', async () => {
        const host = TestBed.createComponent(RowControlsHostComponent);
        host.detectChanges();
        const click = (selector: string): void => host.nativeElement.querySelector(selector).click();
        click('.link');
        click('.field');
        expect(host.componentInstance.clicked).not.toHaveBeenCalled();
        click('.plain');
        expect(host.componentInstance.clicked).toHaveBeenCalledTimes(1);
    });
});

describe('sortRows', () => {
    const sorted = (values: unknown[]): unknown[] =>
        sortRows(values.map((n) => ({ n })), { active: 'n', direction: 'asc' }, textCollator('fr')).map((row) => row.n);

    it('sorts texts as the language does', () => {
        expect(sorted(['Zoé', 'Émile', 'alice', 'Bob', 'item 10', 'item 9'])).toEqual(['alice', 'Bob', 'Émile', 'item 9', 'item 10', 'Zoé']);
    });

    it('gives one order to mixed values, whatever the first one', () => {
        for (const values of [['1a', '9', '10', null], ['10', null, '1a', '9'], [null, '9', '10', '1a']]) {
            expect(sorted(values)).toEqual([null, '9', '10', '1a']);
        }
    });
});
