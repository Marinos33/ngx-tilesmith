# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

`ngx-tilesmith` — an Angular component library (`projects/ngx-tilesmith`) plus a demo app that showcases it (`projects/demo`). Standard Angular CLI multi-project workspace (`angular.json`), not a monorepo tool (no Nx/Lerna).

## Commands

```bash
npm run demo            # build the lib, then serve the demo app (localhost:4200) — use this to see component changes live
npm run watch           # rebuild the lib on file change (development config); pair with `ng serve demo` in another terminal for faster iteration
npm run build:lib       # build the library only (production config)
npm run build:demo      # build the demo app only
npm run build:all       # build lib then demo
npm test                # ng test ngx-tilesmith — Karma/Jasmine, watch mode, real Chrome
npm run test:ci         # same, single run, headless
npm run lint            # eslint . (repo-wide)
npm run lint:fix
```

Notes:
- The demo app imports the library from `dist/ngx-tilesmith` (see `paths` in `tsconfig.json`), hence `npm run demo` always builds the lib first. If you edit a lib file and the demo doesn't pick it up, rebuild the lib.
- Only `ngx-tilesmith` has a `test` architect target with specs (`projects/ngx-tilesmith/src/lib/components/**/*.spec.ts`); the demo app has none.
- To run a single spec file, narrow it with Jasmine's `fdescribe`/`fit` in that file, or pass `--include` to the karma builder, e.g. `ng test ngx-tilesmith --include='**/grid.component.spec.ts'`.
- Library build uses `ng-packagr` in partial-compilation mode (Angular Package Format output to `dist/ngx-tilesmith`).

## Architecture

### Component folders and naming

One folder per component under `projects/ngx-tilesmith/src/lib/components/`, one version of each. Every exported name carries the `Tilesmith` prefix (`TilesmithGridComponent`, `TilesmithMenuItem`, ...); what is internal does not need it and is not exported from the folder's `index.ts` (`ConfirmDialogComponent`, `MenuNavState`, ...). Selectors (`ngx-tilesmith-*`) and CSS custom properties (`--ngx-tilesmith-*`) always carry it.

The product name is Tilesmith. The npm package, selectors and CSS custom properties use `ngx-tilesmith`, attribute directives use `ngxTilesmith` (`ngxTilesmithCellDef`), and TypeScript names use `Tilesmith` (`TILESMITH_` for constants).

Types shared with callers live in the component's `.model.ts` (e.g. `grid/grid.model.ts`, `breadcrumb/breadcrumb.model.ts`). Declare each exported name once: the barrel re-exports everything, so a duplicate collides.

### Barrel exports

`public-api.ts` → `lib/components/index.ts` → one `export * from './<component>/index'` per component. Each component folder's own `index.ts` re-exports its `.component.ts`, and where present, its `.model.ts` (types/interfaces/defaults) and `.service.ts` (e.g. `confirm-dialog`, `toast`). Adding a new component means adding both its own `index.ts` and a line in `lib/components/index.ts`.

### Component vs. service-based APIs

Most components are used directly as elements (`<ngx-tilesmith-grid>`, `<ngx-tilesmith-sidebar>`, ...). Two are consumed through an injectable service instead, with their component being an implementation detail you don't reference directly:
- `confirm-dialog`: inject `TilesmithConfirm`, call `.ask(...)` — opens `ConfirmDialogComponent` through `TilesmithDialog` under the hood.
- `toast`: `provideTilesmithToasts()` (an `EnvironmentProviders` factory) wired in app config, then inject `TilesmithToast` to fire toasts; `ToastHostComponent` is the CDK-overlay-based host that renders them.

`theme-switcher` has both: the button, and `TilesmithThemes`, the only code that sets the variables of a theme on `<html>`. The demo's theme editor goes through it too.

### Selector prefixes are lint-enforced

`eslint.config.js` enforces `ngx-tilesmith` (elements) and `ngxTilesmith` (attributes) as the selector prefix for everything under `projects/ngx-tilesmith/**`, and `app` for `projects/demo/**` — a new component with the wrong prefix fails lint, not just style review.

### State pattern in components

Components use Angular signals throughout (`signal`, `computed`, `effect`, `input()`/`output()` function-based APIs, `viewChild()`), not `@Input()`/`@Output()` decorators or RxJS-in-templates. `toSignal()` (from `@angular/core/rxjs-interop`) is the standard way to bridge an Observable (e.g. CDK's `BreakpointObserver`) into a signal. Per-instance mutable UI state that several nested components need to share (e.g. sidebar menu expand/collapse) is factored into a small `@Injectable()` service `provide`d locally on the owning component, not passed down via inputs or written back onto caller-supplied data.

### Form fields

Every form field extends `TilesmithFormControl` (`lib/utils/form-control.ts`: `disabled`, `isDisabled()`, `notifyChange()`, `notifyTouched()`) and lists `provideFormControl(() => TheComponent)` in its providers, so it works with `formControl` and `ngModel`. `select-lookup` predates it and implements the same contract by itself. The line under a field, `hint` or `error`, is `ngx-tilesmith-field-note`, an internal component that is not exported.

### Texts

No text is hard-coded in a template: each one is an input, or a key of the component's `labels` input with an English default in its `.model.ts`.

### Styles

No Angular Material: behaviour comes from `@angular/cdk` and `@angular/aria`, the look from `projects/ngx-tilesmith/src/lib/styles/_tilesmith.scss`. A component stylesheet includes `ts.tokens` in `:host` and reads the private `--_*` variables it sets. Public `--ngx-tilesmith-*` variables are read with a fallback (`var(--ngx-tilesmith-x, default)`) and never declared by the library, so an application can set them at any level.

### Demo app

`projects/demo/src/app/components/<name>/` holds one demo page per library component (usage examples + an API reference table), in a `<section id="<name>-demo">`. Each has its own lazy route, `/components/<name>`. `demo-pages.ts` is the only list to extend: the routes, the sidebar menu and the index of the home page are built from it. When adding or changing a component's public API, keep its API table in sync — it's hand-written, not generated; new pages pass their rows to `app-api-table` (`components/shared/`).

`pages/home.component.*` (route `/`) shows live components, the theme editor (`theme/`, which turns the picked values into a theme for `TilesmithThemes`) and the getting-started text. The sidebar's content area scrolls, not the window.

### End-to-end tests

`e2e/*.py` drive the demo app with Playwright (Python). See `docs/e2e-testing.md`; rebuild the library first, or the demo serves old code.
