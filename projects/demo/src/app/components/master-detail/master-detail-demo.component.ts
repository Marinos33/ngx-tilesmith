import { Component, signal } from '@angular/core';
import {
  TilesmithCellDefDirective,
  TilesmithColumnDefinition,
  TilesmithDetailCellDefDirective,
  TilesmithMasterDetailComponent,
  TilesmithStatusComponent,
  TilesmithSwitchComponent,
} from 'ngx-tilesmith';
import { Observable, delay, map, of } from 'rxjs';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

interface Order {
  id: number;
  client: string;
  status: 'shipped' | 'packing' | 'late';
  orderedAt: Date;
}

interface Line {
  product: string;
  quantity: number;
  price: number;
  inStock: boolean;
}

const LINES: Record<number, Line[]> = {
  1042: [
    { product: 'Oak writing desk', quantity: 2, price: 480, inStock: true },
    { product: 'Desk lamp, brass', quantity: 2, price: 75.5, inStock: true },
    { product: 'Office chair', quantity: 4, price: 210, inStock: false },
  ],
  1043: [
    { product: 'Bookshelf, five shelves', quantity: 1, price: 165, inStock: true },
    { product: 'Whiteboard', quantity: 3, price: 89.9, inStock: true },
  ],
  1044: [],
};

@Component({
  selector: 'app-master-detail-demo',
  imports: [
    ApiTableComponent,
    TilesmithCellDefDirective,
    TilesmithDetailCellDefDirective,
    TilesmithMasterDetailComponent,
    TilesmithStatusComponent,
    TilesmithSwitchComponent,
  ],
  templateUrl: './master-detail-demo.component.html',
})
export class MasterDetailDemoComponent {
  protected readonly singleOpen = signal(false);
  protected readonly requests = signal(0);

  protected readonly orders: Order[] = [
    { id: 1042, client: 'Nakamura Textiles', status: 'shipped', orderedAt: new Date(2026, 8, 2) },
    { id: 1043, client: 'Ferreira & Costa', status: 'packing', orderedAt: new Date(2026, 8, 5) },
    { id: 1044, client: 'Okonkwo Logistics', status: 'packing', orderedAt: new Date(2026, 8, 9) },
    { id: 1045, client: 'Lindqvist Data AB', status: 'late', orderedAt: new Date(2026, 7, 21) },
  ];

  protected readonly columns: TilesmithColumnDefinition<Order>[] = [
    { columnDef: 'id', header: 'Order', cell: (order) => `#${order.id}`, sortable: true, width: '110px', card: 'subtitle' },
    { columnDef: 'client', header: 'Client', cell: (order) => order.client, sortable: true, card: 'title' },
    { columnDef: 'status', header: 'Status', cell: (order) => order.status, sortable: true, width: '150px', card: 'end' },
    { columnDef: 'orderedAt', header: 'Ordered', cell: (order) => order.orderedAt.toLocaleDateString(), type: 'date', sortable: true, width: '140px', card: 'subtitle' },
  ];

  protected readonly lineColumns: TilesmithColumnDefinition<Line>[] = [
    { columnDef: 'product', header: 'Product', cell: (line) => line.product, sortable: true },
    { columnDef: 'inStock', header: 'Stock', cell: (line) => (line.inStock ? 'In stock' : 'On order'), width: '140px' },
    { columnDef: 'quantity', header: 'Quantity', cell: (line) => String(line.quantity), type: 'number', align: 'right', sortable: true, width: '120px' },
    { columnDef: 'price', header: 'Unit price', cell: (line) => `€${line.price.toFixed(2)}`, type: 'number', align: 'right', sortable: true, width: '130px' },
  ];

  protected readonly statuses = {
    shipped: { fill: 'full', tone: 'primary' },
    packing: { fill: 'half', tone: 'accent' },
    late: { fill: 'quarter', tone: 'danger' },
  } as const;

  private attempts = 0;

  /** Stands in for a request. The last order fails the first time, to show the retry. */
  protected readonly linesOf = (order: Order): Observable<Line[]> => {
    this.requests.update((count) => count + 1);
    return of(order.id).pipe(
      delay(700),
      map((id) => {
        if (id === 1045 && this.attempts++ === 0) throw new Error('No connection');
        return LINES[id] ?? [{ product: 'Meeting table', quantity: 1, price: 920, inStock: true }];
      }),
    );
  };

  protected readonly titleOf = (order: Order): string => `Lines of order #${order.id}`;

  protected readonly usage = `<ngx-tilesmith-master-detail
  title="Orders"
  [data]="orders()"
  [columns]="columns"
  [details]="linesOf"
  [detailColumns]="lineColumns"
  [detailTitle]="titleOf"
>
  <!-- A column of the orders, then one of the lines -->
  <ng-template ngxTilesmithCellDef="status" let-row let-value="value">...</ng-template>
  <ng-template ngxTilesmithDetailCellDef="inStock" let-row let-value="value">...</ng-template>
</ngx-tilesmith-master-detail>`;

  protected readonly usageTs = `// Called when a row is first opened. An array works as well.
linesOf = (order: Order) => this.http.get<Line[]>(\`/api/orders/\${order.id}/lines\`);
titleOf = (order: Order) => \`Lines of order #\${order.id}\`;`;

  protected readonly inputs: ApiRow[] = [
    { name: 'data', type: 'T[]', description: 'Required. The rows of the main grid.' },
    { name: 'columns', type: 'TilesmithColumnDefinition<T>[]', description: 'Required. Its columns, as in the grid.' },
    { name: 'details', type: '(row: T) => D[] | Observable<D[]> | Promise<D[]>', description: 'Required. The detail rows of a row, asked for when it is first opened and kept until data changes.' },
    { name: 'detailColumns', type: 'TilesmithColumnDefinition<D>[]', description: 'Required. Columns of the detail grid.' },
    { name: 'detailTitle', type: '(row: T) => string', default: 'undefined', description: 'Title above the detail rows.' },
    { name: 'singleOpen', type: 'boolean', default: 'false', description: 'Opening a row closes the one that was open.' },
    { name: 'totalItemsCount', type: 'number', default: 'data.length', description: 'Number of rows on the server, for the pagination.' },
    { name: 'title', type: 'string', default: "''", description: 'Title of the main grid.' },
    { name: 'headingLevel', type: 'number', default: '2', description: 'Outline level of the title. The detail title is one level under.' },
    { name: 'actions', type: 'TilesmithActionDefinition<T>[]', default: '[]', description: 'Actions of the main rows.' },
    { name: 'isLoading', type: 'boolean', default: 'false', description: 'The main rows are loading.' },
    { name: 'showSearchBar', type: 'boolean', default: 'false', description: 'Search field above the main grid. The page does the searching.' },
    { name: 'showRefreshButton', type: 'boolean', default: 'false', description: 'Refresh button above the main grid.' },
    { name: 'showPaginator', type: 'boolean', default: 'true', description: 'Pagination under the main grid. The detail grids have none.' },
    { name: 'defaultPageSize', type: 'number', default: '25', description: 'Rows per page at start.' },
    { name: 'rowId', type: '(row: T) => unknown', default: 'undefined', description: 'What identifies a row, so that it stays open when data is fetched again.' },
    { name: 'rowLabel', type: '(row: T) => string', default: 'undefined', description: "What names a row in its buttons' labels. The title column by default." },
    { name: 'noDataText', type: 'string', default: "'No data available'", description: 'Text of an empty main grid.' },
    { name: 'labels', type: 'TilesmithMasterDetailLabels', default: '{}', description: 'Texts of both grids, plus detailsEmptyText, detailsErrorText and detailsRetryLabel.' },
  ];

  protected readonly outputs: ApiRow[] = [
    { name: 'pageChange', type: 'TilesmithPageChangeEvent', description: 'Another page or page size of the main grid.' },
    { name: 'sortChange', type: 'TilesmithSortChangeEvent', description: 'The main grid is sorted another way.' },
    { name: 'searchChange', type: 'string', description: 'Text of the search field, once typing pauses.' },
    { name: 'refresh', type: 'TilesmithPageChangeEvent', description: 'The refresh button was pressed.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-master-detail-header-bg', default: '--ngx-tilesmith-field', description: 'Header row of a detail grid.' },
    { name: '--ngx-tilesmith-master-detail-header-text', default: '--ngx-tilesmith-ink', description: 'Text of that header.' },
    { name: '--ngx-tilesmith-master-detail-radius', default: '--ngx-tilesmith-radius-field', description: 'Corners of a detail grid.' },
  ];
}
