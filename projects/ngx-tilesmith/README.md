# Tilesmith

An Angular component library with a geometric look of its own, built on `@angular/cdk` and `@angular/aria`, without Angular Material. This page documents the grid and the breadcrumb; the [demo](https://marinos33.github.io/ngx-tilesmith/) documents every component.

## Features

- **Generic Data Grid Component** (`ngx-tilesmith-grid`) with full TypeScript generics support
- **Breadcrumb Navigation Component** (`ngx-tilesmith-breadcrumb`) with router links and action steps
- **Configurable columns** with sorting, resizing, and drag-and-drop reordering
- **Built-in search, filtering, and date range filtering**
- **Row selection** with multi-select support
- **Pagination** with customizable page sizes
- **Action buttons** with support for menus when too many actions
- **Fully customizable labels** for internationalization (i18n)
- **Theming support** via CSS custom properties

## Installation

```bash
npm install ngx-tilesmith
```

Use the package major that matches your Angular major: `22.x` with Angular 22.

It needs `@angular/cdk`, `@angular/aria` (same version as the CDK), `@angular/forms`, `@angular/router` and `rxjs`. No global stylesheet, icon font or provider is needed for the grid and the breadcrumb.

## Theming

Set the CSS variables you want on `:root`, on a section or on one component:

```css
:root {
  --ngx-tilesmith-primary: light-dark(#0b6b57, #6fd8c0);
  --ngx-tilesmith-on-primary: light-dark(#ffffff, #10231e);
  --ngx-tilesmith-radius-field: 8px;
  --ngx-tilesmith-font: 'Inter', sans-serif;
}
```

The library also comes with ready-made themes, `TILESMITH_THEMES`. `<ngx-tilesmith-theme-switcher />` lets the user pick one, and the `TilesmithThemes` service applies one from your code.

Dark mode follows `color-scheme: dark`, or the class `dark-theme` on `<html>`.

## Usage

### Basic Example

```typescript
import { TilesmithColumnDefinition, TilesmithGridComponent, TilesmithGridLabels } from 'ngx-tilesmith';

@Component({
  imports: [TilesmithGridComponent],
  template: `
    <ngx-tilesmith-grid
      [data]="data"
      [columns]="columns"
      [totalItemsCount]="total"
      [labels]="gridLabels"
      noDataText="No items found"
      (pageChange)="onPageChange($event)"
    />
  `,
})
export class MyComponent {
  data: MyDataType[] = [];
  total = 0;

  columns: TilesmithColumnDefinition<MyDataType>[] = [
    { columnDef: 'name', header: 'Name', cell: (row) => row.name, sortable: true },
    { columnDef: 'date', header: 'Date', cell: (row) => row.date, type: 'date', sortable: true },
  ];

  // Customize labels for i18n
  gridLabels: TilesmithGridLabels = {
    searchPlaceholder: 'Search items…',
    refreshTooltip: 'Refresh data',
  };
}
```

### Customizable Labels

The grid supports full label customization via the `labels` input. This is ideal for internationalization:

```typescript
const frenchLabels: TilesmithGridLabels = {
  searchPlaceholder: 'Rechercher…',
  filterLabel: 'Filtre',
  refreshTooltip: 'Actualiser',
  addTooltip: 'Ajouter',
  deleteTooltip: 'Supprimer',
  clearDateTooltip: 'Effacer',
  moreActionsTooltip: "Plus d'actions",
  actionsColumnHeader: 'Actions',
  startDatePlaceholder: 'Date début',
  endDatePlaceholder: 'Date fin',
  selectAllAriaLabel: 'Sélectionner tout',
  selectRowAriaLabel: 'Sélectionner la ligne',
  resizeColumnTitle: 'Redimensionner la colonne',
  loadingLabel: 'Chargement…',
  filterNoneText: 'Tous',
  itemsPerPageLabel: 'Lignes par page :',
  rangeLabel: '{start} – {end} sur {total}',
  firstPageLabel: 'Première page',
  previousPageLabel: 'Page précédente',
  nextPageLabel: 'Page suivante',
  lastPageLabel: 'Dernière page',
  clearSearchLabel: 'Effacer la recherche',
  resetColumnsTooltip: 'Rétablir les colonnes',
  columnMovedText: '{column}, position {position} sur {total}',
  columnResizedText: '{column}, {width} pixels',
  filtersToggleLabel: 'Filtres et tri',
  sortLabel: 'Trier par',
  sortNoneText: 'Aucun tri',
  sortAscendingText: '{column}, croissant',
  sortDescendingText: '{column}, décroissant',
};
```

### Available Inputs

| Input                   | Type                        | Default               | Description                          |
| ----------------------- | --------------------------- | --------------------- | ------------------------------------ |
| `data`                  | `T[]`                       | **required**          | Array of data to display             |
| `columns`               | `TilesmithColumnDefinition<T>[]` | **required**          | Column definitions                   |
| `totalItemsCount`       | `number`                    | **required**          | Total number of items for pagination |
| `isLoading`             | `boolean`                   | `false`               | Show the loading state               |
| `actions`               | `TilesmithActionDefinition<T>[]` | `undefined`           | Row actions                          |
| `filterOptions`         | `TilesmithFilterOption[]`        | `[]`                  | Options of the filter dropdown       |
| `labels`                | `TilesmithGridLabels`            | `{}`                  | Custom labels for i18n               |
| `title`                 | `string`                    | `''`                  | Optional grid title                  |
| `noDataText`            | `string`                    | `'No data available'` | Text when no data                    |
| `emptyValuePlaceholder` | `string`                    | `'/'`                 | Text for empty cell values           |
| `showSearchBar`         | `boolean`                   | `false`               | Show search input                    |
| `showFilter`            | `boolean`                   | `false`               | Show filter dropdown                 |
| `showFilterSearch`      | `boolean`                   | `true`                | Show a search box in the filter      |
| `showDateRangeFilter`   | `boolean`                   | `false`               | Show date range picker               |
| `showAddButton`         | `boolean`                   | `false`               | Show add button                      |
| `showRefreshButton`     | `boolean`                   | `true`                | Show refresh button                  |
| `showPaginator`         | `boolean`                   | `true`                | Show the pagination                  |
| `showRemoveButton`      | `boolean`                   | `false`               | Show remove button                   |
| `showSelectionColumn`   | `boolean`                   | `false`               | Show row selection checkboxes        |
| `enableColumnResizing`  | `boolean`                   | `true`                | Enable column resizing               |
| `stickyHeader`          | `boolean`                   | `true`                | Make header row sticky               |
| `maxActionButtons`      | `number`                    | `4`                   | Max actions as buttons before menu   |
| `pageSizeOptions`       | `number[]`                  | `[10, 25, 50, 100]`   | Page size options                    |
| `defaultPageSize`       | `number`                    | `25`                  | Default page size                    |
| `defaultSortColumn`     | `string`                    | `''`                  | Column sorted at start               |
| `defaultSortDirection`  | `'asc' \| 'desc'`           | `'asc'`               | Sort direction at start              |
| `defaultFilterOption`   | `TilesmithFilterOption \| null`  | `null`                | Filter selected at start             |
| `defaultStartDate`      | `Date \| null`              | `null`                | Start date at start                  |
| `defaultEndDate`        | `Date \| null`              | `null`                | End date at start                    |
| `dateRangeLabel`        | `string`                    | `'Date Range'`        | Label of the date range picker       |
| `actionsColumnWidth`    | `string`                    | `'auto'`              | Width of the actions column          |
| `actionsColumnAlign`    | `TilesmithColumnAlignment`       | `'center'`            | Alignment of the actions column      |
| `columnMinWidth`        | `number`                    | `120`                 | Minimum column width in px           |
| `hasNext`               | `boolean`                   | `false`               | More rows to load on scroll          |
| `dateRangePresets`      | `TilesmithDateRangePreset[]`       | built-in presets      | Quick ranges; `[]` hides the menu    |
| `detailLabel`           | `(row: T) => string`        | `undefined`           | Accessible name of the expand button |
| `rowLabel`              | `(row: T) => string`        | `undefined`           | Names a row in its buttons' labels   |
| `headingLevel`          | `number`                    | `2`                   | Outline level of the title           |
| `noDataIcon`            | `string`                    | `'inbox'`             | Icon of the empty state              |
| `noDataMessage`         | `string`                    | `''`                  | Second line of the empty state       |
| `noDataActionLabel`     | `string`                    | `''`                  | Button of the empty state            |
| `mobileLayout`          | `'cards' \| 'table'`        | `'cards'`             | What the grid shows under 600px      |

On a phone each row is a card. `card` on a column definition says where it goes: `'title'`, `'subtitle'`, `'end'`, `'detail'` or `'hidden'`. By default the first column is the title and the others are details.

From the keyboard, on a focused column header, Shift with an arrow key moves the column and Alt with an arrow key resizes it. When something listens to `rowClick`, the rows can be reached with Tab and the up and down arrows, and Enter opens one.

## Master Detail Component

A grid whose rows open on a second grid. The detail rows are asked for when a row is first opened.

```html
<ngx-tilesmith-master-detail
  title="Orders"
  [data]="orders()"
  [columns]="columns"
  [details]="linesOf"
  [detailColumns]="lineColumns"
/>
```

```typescript
// An array, an Observable or a Promise
linesOf = (order: Order) => this.http.get<Line[]>(`/api/orders/${order.id}/lines`);
```

## Breadcrumb Component

```html
<ngx-tilesmith-breadcrumb [items]="items" [disabled]="loading()" ariaLabel="Fil d'Ariane" />
```

```typescript
items: TilesmithBreadcrumbItem[] = [
  { label: 'Users', route: '/users' },
  { label: 'Edit profile', action: () => this.editProfile() },
  { label: 'John Doe', active: true },
];
```

### Available Inputs

| Input       | Type                 | Default        | Description                                    |
| ----------- | -------------------- | -------------- | ---------------------------------------------- |
| `items`     | `TilesmithBreadcrumbItem[]` | **required**   | Steps of the trail                             |
| `disabled`  | `boolean`            | `false`        | Freezes every step                             |
| `bordered`  | `boolean`            | `true`         | Draws the frame; `false` inside a framed block |
| `ariaLabel` | `string`             | `'Breadcrumb'` | Accessible name of the navigation landmark     |
| `collapseOnMobile` | `boolean`     | `true`         | Folds the middle of a long trail into a menu   |
| `moreLabel` | `string`             | `'Show hidden steps'` | Accessible name of that menu's button   |

### Breadcrumb Item Properties

| Property      | Type                                          | Description                                    |
| ------------- | --------------------------------------------- | ---------------------------------------------- |
| `label`       | `string`                                      | Display text                                   |
| `route`       | `string \| string[]`                          | Router navigation path                         |
| `queryParams` | `Record<string, string \| number \| boolean>` | Query parameters of the route                  |
| `action`      | `() => void`                                  | Runs on click; ignored when `route` is set     |
| `disabled`    | `boolean`                                     | Whether the step is disabled                   |
| `active`      | `boolean`                                     | Whether the step is the current page           |
| `clickable`   | `boolean`                                     | `false` renders a plain label                  |

## Building

From the root of the repository:

```bash
npm run build:lib
```

The build artifacts are placed in `dist/ngx-tilesmith`.

## Running unit tests

```bash
npm test          # watch mode
npm run test:ci   # single headless run
```

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
