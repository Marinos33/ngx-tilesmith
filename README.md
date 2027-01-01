# Tilesmith

[![npm](https://img.shields.io/npm/v/ngx-tilesmith)](https://www.npmjs.com/package/ngx-tilesmith)

A comprehensive Angular component library built with modern design principles, accessibility, and developer experience in mind.

[See the demo](https://marinos33.github.io/ngx-tilesmith/)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.webp" />
  <img src="docs/images/home-light.webp" alt="Home page of the demo: the band of tiles, the sidebar and an order form next to its grid" />
</picture>

## Features

- 🎨 **Modern Design**: A geometric look of its own, without Angular Material, themed with a few CSS variables
- ♿ **Accessible**: Full ARIA support, keyboard navigation, and screen reader compatibility
- ⚡ **Performant**: Optimized with Angular signals, lazy loading, and efficient change detection
- 🔧 **Developer Friendly**: TypeScript support, comprehensive documentation, and easy customization
- 🌐 **Internationalization Ready**: Built-in language selector and theme toggle support

## Installation

```bash
npm install ngx-tilesmith
```

Use the package major that matches your Angular major: `22.x` with Angular 22.

The components need no global stylesheet, no icon font and no provider. Only toasts need one, see below.

## Theming

Colours, corners and fonts are CSS variables. Set the ones you want on `:root`, on a section or on one component:

```css
:root {
  --ngx-tilesmith-primary: light-dark(#0b6b57, #6fd8c0);
  --ngx-tilesmith-on-primary: light-dark(#ffffff, #10231e);
  --ngx-tilesmith-radius-field: 8px;
  --ngx-tilesmith-radius-button: 8px;
  --ngx-tilesmith-font: 'Inter', sans-serif;
}
```

`projects/demo/src/styles/tilesmith-theme.css` lists the shared variables with their default values. Dialogs, menus, tooltips and toasts are rendered at the end of `<body>`: they only see what is set on `:root` or `body`.

Dark mode follows `color-scheme: dark`, or the class `dark-theme` on `<html>`, which the header's theme switch toggles.

The library comes with ready-made themes, `TILESMITH_THEMES`, each with a light and a dark version. `<ngx-tilesmith-theme-switcher />` lets the user pick one:

![The same page in four looks: Ocean light, Forest dark, Sunset light and Ocean dark](docs/images/themes.webp)

In an Angular Material application, point the variables at its tokens to blend in:

```css
:root {
  --ngx-tilesmith-primary: var(--mat-sys-primary);
  --ngx-tilesmith-on-primary: var(--mat-sys-on-primary);
  --ngx-tilesmith-ink: var(--mat-sys-on-surface);
  --ngx-tilesmith-muted: var(--mat-sys-on-surface-variant);
  --ngx-tilesmith-surface: var(--mat-sys-surface);
  --ngx-tilesmith-field: var(--mat-sys-surface-container-high);
}
```

### Icons

Everywhere an icon name is expected, use one the library draws (`TILESMITH_ICONS`) or add your own. Any other name falls back on the Material Icons font, if your page loads it.

```typescript
provideTilesmithIcons({ paths: { rocket: 'M12 3l5 7v8H7v-8z' } });
```

## Quick Start

Import the components you need in your standalone component:

```typescript
import { TilesmithGridComponent, TilesmithHeaderComponent } from 'ngx-tilesmith';

@Component({
  imports: [TilesmithGridComponent, TilesmithHeaderComponent],
  // ...
})
export class MyComponent {}
```

## Components

The demo app shows every component with its full API table.

### Header (`TilesmithHeaderComponent`)

A flexible header component with navigation, theme toggle, language selector, and customizable branding.

```html
<ngx-tilesmith-header
  [config]="headerConfig"
  [navItems]="navItems"
  (themeChange)="onThemeChange($event)"
  (languageChange)="onLanguageChange($event)"
>
</ngx-tilesmith-header>
```

### Grid (`TilesmithGridComponent`)

A powerful data grid component with sorting, filtering, pagination, and customizable actions. Under 600px each row becomes a card: the `card` of a column says where it goes, and `mobileLayout="table"` keeps the table.

```html
<ngx-tilesmith-grid
  [data]="myData"
  [columns]="myColumns"
  [totalItemsCount]="total"
  [actions]="myActions"
>
</ngx-tilesmith-grid>
```

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/grid-dark.webp" />
  <img src="docs/images/grid-light.webp" alt="A grid of invoices with search, filter, date range, selection and pagination" />
</picture>

### Master Detail (`TilesmithMasterDetailComponent`)

A grid whose rows open on a second grid. The detail rows are asked for when a row is first opened.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/master-detail-dark.webp" />
  <img src="docs/images/master-detail-light.webp" alt="A grid of orders, one of them open on its lines" />
</picture>

### Breadcrumb (`TilesmithBreadcrumbComponent`)

Navigation trail with router links, action steps and plain labels.

### Multi-Select (`TilesmithMultiSelectComponent`)

Multi-select dropdown with optional search and a clear button. Controlled through `selectedIds`, or bound to an Angular form.

### Select Lookup (`TilesmithSelectLookupComponent`)

Single-choice select, usable in Angular forms, with a loading state.

### Text Field (`TilesmithTextFieldComponent`), Checkbox (`TilesmithCheckboxComponent`), Radio Group (`TilesmithRadioGroupComponent`) and Switch (`TilesmithSwitchComponent`)

The other form fields. All of them, the selects and the date range included, work with `formControl` and `ngModel`, and take a `hint` and an `error`:

```html
<ngx-tilesmith-text-field
  label="Billing email"
  type="email"
  [formControl]="email"
  [error]="email.touched && email.invalid ? 'Enter an address such as name@example.com.' : ''"
/>
<ngx-tilesmith-checkbox [(checked)]="agreed">I accept the terms</ngx-tilesmith-checkbox>
```

### Tabs (`TilesmithTabsComponent`)

Panels of one page, shown one at a time:

```html
<ngx-tilesmith-tabs label="Invoice" [(selected)]="open">
  <ngx-tilesmith-tab label="Lines" value="lines" [badge]="3">...</ngx-tilesmith-tab>
  <ngx-tilesmith-tab label="Client" value="client">...</ngx-tilesmith-tab>
</ngx-tilesmith-tabs>
```

### Status (`TilesmithStatusComponent`) and Pattern (`TilesmithPatternComponent`)

A state shown as a disc that is full, half, a quarter or not filled, so it reads without its colour; and the library's band of tiles, for a header or an empty page.

### Transfer Box (`TilesmithTransferBoxComponent`)

Dual-list transfer component for moving items between lists.

### Sidebar (`TilesmithSidebarComponent`)

Navigation drawer with nested groups, search and an icon-only collapsed mode.

### Date Range (`TilesmithDateRangeComponent`)

Date range field, typed or picked in a calendar, with optional quick ranges. Follows the application's `LOCALE_ID`.

### Filter Panel (`TilesmithFilterPanelComponent`)

Filter bar with chips, projected into the grid or used on its own.

### Dialogs (`TilesmithDialog`, `TilesmithConfirm`) and toasts (`TilesmithToast`)

Services: inject them instead of using the components directly. Toasts need `provideTilesmithToasts()` in the application config.

### Skeleton (`TilesmithSkeletonComponent`) and Empty State (`TilesmithEmptyStateComponent`)

Placeholders for content that is loading or missing.

### Button (`TilesmithButtonComponent`), tooltip (`TilesmithTooltipDirective`) and icon (`TilesmithIconComponent`)

The library's own pieces, for the pages around it:

```html
<button type="button" ngxTilesmithButton="outline" ngxTilesmithTooltip="Back to the list">
  <ngx-tilesmith-icon name="arrow_back" /> Back
</button>
```

`ngxTilesmithButton` takes `solid` (the default), `outline`, `text` or `icon`, and `[danger]="true"`. `[loading]="true"` shows progress and ignores clicks.

## Demo

To see the components in action, run the demo application:

```bash
npm install
npm run demo
```

Then navigate to `http://localhost:4200` in your browser.

`.github/workflows/pages.yml` publishes the demo on GitHub Pages at each push on `main`, once Pages is turned on in the repository settings with GitHub Actions as its source.

## Building

To build the library:

```bash
npm run build:lib
```

## Testing

Run unit tests:

```bash
npm test          # watch mode
npm run test:ci   # single headless run
```

End-to-end tests: see [docs/e2e-testing.md](docs/e2e-testing.md).

## Releasing

See [docs/releasing.md](docs/releasing.md).

## Peer Dependencies

This library requires the following peer dependencies:

- `@angular/common` ^22.0.0
- `@angular/core` ^22.0.0
- `@angular/forms` ^22.0.0
- `@angular/router` ^22.0.0
- `rxjs` ^7.4.0
- `@angular/cdk` ^22.1.4
- `@angular/aria` ^22.1.4, in the same version as `@angular/cdk`

## License

MIT
