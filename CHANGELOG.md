# Changelog

## Unreleased

### Breaking changes

- Every exported name now carries the prefix: `MenuItem`, `SelectOption`, `TransferItem`, `TransferBoxLabels`, `DialogComponent`, `DialogActionsDirective`, `FilterPanelComponent`, `EmptyStateComponent`, `SkeletonComponent`, `SkeletonVariant` and `SkeletonAnimation` become `TilesmithMenuItem`, `TilesmithSelectOption`, and so on.
- `ConfirmDialogComponent` and `TilesmithMenuListComponent` are no longer exported: use `TilesmithConfirm` and `TilesmithSidebarComponent`.
- Grid: a row that leaves `data` is no longer selected, unless `rowId` is set. `validateColumnWidths()` and `isAtMinWidth()` are gone, and `resetColumnWidths()` restores the declared widths.
- Multi-select: the clear button emits `selectionChange` with `[]` outside a form too.
- Peer dependencies accept Angular 22 only.

### Added

- Master detail: `ngx-tilesmith-master-detail`, a grid whose rows open on a second grid.
- Theme switcher: `ngx-tilesmith-theme-switcher`, eight ready-made themes (`TILESMITH_THEMES`) and the `TilesmithThemes` service.
- Icon: 148 more drawn icons.
- Grid: `showPaginator`.
- Grid: `rowId`, to keep the selection from one page to the next.
- Sidebar: `matchSubPages` on an entry, to highlight it on the pages under its link.
- Dialog: `injector` and `viewContainerRef`.

### Fixed

- Grid: a search, a filter or dates go back to the first page; rows stay open when others are added; a click on a link or a field of a row is not a click on the row; texts sort as the language does; a first page too short to scroll asks for the next one; the button that restores the columns also shows when only their order can change.
- Grid: the arrow keys skip the rows of a grid opened under a row.
- Date range: quick ranges respect `minDate` and `maxDate`; an invalid date counts as no date.
- Filter panel: Escape no longer drops pending changes.
- Sidebar: the `over` drawer closes after a choice on a wide screen; undeclared query parameters no longer remove the highlight; two groups of the same name open separately; Space presses an entry without a link.
- Transfer box: counts stay right during a search, and `itemsChanged` is emitted only when something moved; spaces around a search are ignored.
- Toast: `max` below 1 no longer hides every message.
- Icon: a name such as `constructor` draws nothing odd.
- Header: `languageChange` reports a restored language; `mailto:` and other addresses open as external links; it renders on a server.
- Tooltip: the text follows its input while shown.
