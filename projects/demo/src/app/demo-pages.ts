import { Type } from '@angular/core';
import { Routes } from '@angular/router';

/** One page per component of the library, at `/components/<path>`. Routes, menu and home page are built from this list. */
export interface DemoPage {
  path: string;
  name: string;
  /** What it is for, in one line. */
  summary: string;
  load: () => Promise<Type<unknown>>;
}

export interface DemoGroup {
  name: string;
  icon: string;
  pages: DemoPage[];
}

export const DEMO_GROUPS: DemoGroup[] = [
  {
    name: 'Essentials',
    icon: 'dashboard',
    pages: [
      { path: 'button', name: 'Button', summary: 'Four weights, a destructive tone and a loading state', load: () => import('./components/button/button-demo.component').then((m) => m.ButtonDemoComponent) },
      { path: 'icon', name: 'Icon', summary: 'The drawn set, your own paths, or an icon font', load: () => import('./components/icon/icon-demo.component').then((m) => m.IconDemoComponent) },
      { path: 'tooltip', name: 'Tooltip', summary: 'A short hint on hover and keyboard focus', load: () => import('./components/tooltip/tooltip-demo.component').then((m) => m.TooltipDemoComponent) },
      { path: 'status', name: 'Status', summary: 'A state readable without its colour', load: () => import('./components/status/status-demo.component').then((m) => m.StatusDemoComponent) },
      { path: 'pattern', name: 'Pattern', summary: 'The band of tiles, in your colours', load: () => import('./components/pattern/pattern-demo.component').then((m) => m.PatternDemoComponent) },
      { path: 'theme-switcher', name: 'Theme Switcher', summary: 'Another look for the whole application, in one click', load: () => import('./components/theme-switcher/theme-switcher-demo.component').then((m) => m.ThemeSwitcherDemoComponent) },
      { path: 'skeleton', name: 'Skeleton', summary: 'The shape of content that is loading', load: () => import('./components/skeleton/skeleton-demo.component').then((m) => m.SkeletonDemoComponent) },
    ],
  },
  {
    name: 'Forms',
    icon: 'edit',
    pages: [
      { path: 'text-field', name: 'Text Field', summary: 'One line or several, with a hint and an error', load: () => import('./components/text-field/text-field-demo.component').then((m) => m.TextFieldDemoComponent) },
      { path: 'checkbox', name: 'Checkbox', summary: 'One yes or no, or a partial selection', load: () => import('./components/checkbox/checkbox-demo.component').then((m) => m.CheckboxDemoComponent) },
      { path: 'radio-group', name: 'Radio Group', summary: 'One choice among a few, all visible', load: () => import('./components/radio-group/radio-group-demo.component').then((m) => m.RadioGroupDemoComponent) },
      { path: 'switch', name: 'Switch', summary: 'A setting that applies at once', load: () => import('./components/switch/switch-demo.component').then((m) => m.SwitchDemoComponent) },
      { path: 'select-lookup', name: 'Select Lookup', summary: 'One choice in a searchable list', load: () => import('./components/select-lookup/select-lookup-demo.component').then((m) => m.SelectLookupDemoComponent) },
      { path: 'multi-select', name: 'Multi Select', summary: 'Several choices, summed up in the field', load: () => import('./components/multi-select/multi-select-demo.component').then((m) => m.MultiSelectDemoComponent) },
      { path: 'date-range', name: 'Date Range & Empty', summary: 'Two dates typed or picked, and the page with nothing in it', load: () => import('./components/date-range/date-range-demo.component').then((m) => m.DateRangeDemoComponent) },
    ],
  },
  {
    name: 'Navigation',
    icon: 'menu',
    pages: [
      { path: 'header', name: 'Header', summary: 'Logo, menus, theme and language', load: () => import('./components/header/header-demo.component').then((m) => m.HeaderDemoComponent) },
      { path: 'sidebar', name: 'Sidebar', summary: 'A searchable menu that folds to icons', load: () => import('./components/sidebar/sidebar-demo.component').then((m) => m.SidebarDemoComponent) },
      { path: 'breadcrumb', name: 'Breadcrumb', summary: 'Where the page is, and the way back', load: () => import('./components/breadcrumb/breadcrumb-demo.component').then((m) => m.BreadcrumbDemoComponent) },
      { path: 'tabs', name: 'Tabs', summary: 'Panels of one page, one at a time', load: () => import('./components/tabs/tabs-demo.component').then((m) => m.TabsDemoComponent) },
    ],
  },
  {
    name: 'Data',
    icon: 'filter_list',
    pages: [
      { path: 'grid', name: 'Grid', summary: 'Sort, filter, resize, select; cards on a phone', load: () => import('./components/grid/grid-demo.component').then((m) => m.GridDemoComponent) },
      { path: 'master-detail', name: 'Master Detail', summary: 'Rows that open on a grid of their own', load: () => import('./components/master-detail/master-detail-demo.component').then((m) => m.MasterDetailDemoComponent) },
      { path: 'filter-panel', name: 'Filter Panel', summary: 'Filters in a panel, active ones as chips', load: () => import('./components/filter-panel/filter-panel-demo.component').then((m) => m.FilterPanelDemoComponent) },
      { path: 'transfer-box', name: 'Transfer Box', summary: 'Items moved from one list to the other', load: () => import('./components/transfer-box/transfer-box-demo.component').then((m) => m.TransferBoxDemoComponent) },
    ],
  },
  {
    name: 'Messages',
    icon: 'info',
    pages: [
      { path: 'feedback', name: 'Toasts & Confirm', summary: 'What just happened, and a question before it does', load: () => import('./components/feedback/feedback-demo.component').then((m) => m.FeedbackDemoComponent) },
      { path: 'dialog', name: 'Dialog', summary: 'Your own component in a window', load: () => import('./components/dialog/dialog-demo.component').then((m) => m.DialogDemoComponent) },
    ],
  },
];

export const DEMO_ROUTES: Routes = DEMO_GROUPS.flatMap((group) => group.pages).map((page) => ({
  path: `components/${page.path}`,
  title: `${page.name} · Tilesmith`,
  loadComponent: page.load,
}));
