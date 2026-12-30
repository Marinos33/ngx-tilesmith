import { Component, inject } from '@angular/core';
import { TILESMITH_THEMES, TilesmithButtonComponent, TilesmithThemeSwitcherComponent, TilesmithThemes } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-theme-switcher-demo',
  imports: [ApiTableComponent, TilesmithButtonComponent, TilesmithThemeSwitcherComponent],
  templateUrl: './theme-switcher-demo.component.html',
})
export class ThemeSwitcherDemoComponent {
  protected readonly service = inject(TilesmithThemes);
  protected readonly themes = TILESMITH_THEMES;

  protected readonly usage = `<ngx-tilesmith-theme-switcher />

<!-- In the header: pass it as a template -->
<ng-template #themes><ngx-tilesmith-theme-switcher /></ng-template>
<ngx-tilesmith-header [rightContentTemplate]="themes" />`;

  protected readonly usageTs = `import { TILESMITH_THEMES, TilesmithTheme, TilesmithThemes } from 'ngx-tilesmith';

// Your own, next to the ready-made ones: <ngx-tilesmith-theme-switcher [themes]="themes" />
const brand: TilesmithTheme = {
  id: 'brand',
  name: 'Our brand',
  variables: {
    '--ngx-tilesmith-primary': 'light-dark(#0b6b57, #6fd8c0)',
    '--ngx-tilesmith-on-primary': 'light-dark(#ffffff, #10231e)',
    '--ngx-tilesmith-radius-field': '8px',
  },
};
themes = [brand, ...TILESMITH_THEMES];

// Or without the button
inject(TilesmithThemes).use(brand);`;

  protected readonly inputs: ApiRow[] = [
    { name: 'themes', type: 'readonly TilesmithTheme[]', default: 'TILESMITH_THEMES', description: 'Themes of the list: { id, name, variables }.' },
    { name: 'label', type: 'string', default: "'Theme'", description: 'Tooltip and accessible name of the button and the list.' },
    { name: 'showName', type: 'boolean', default: 'false', description: 'Writes the name of the current theme next to the icon.' },
    { name: 'storageKey', type: 'string', default: "'ngx-tilesmith-theme'", description: "Where the browser remembers the choice. '' remembers nothing." },
  ];

  protected readonly outputs: ApiRow[] = [
    { name: 'themeChange', type: 'TilesmithTheme', description: 'A theme was picked in the list. It is already applied.' },
  ];

  protected readonly serviceRows: ApiRow[] = [
    { name: 'current', type: 'Signal<TilesmithTheme>', description: 'The theme in use.' },
    { name: 'use(theme)', type: 'void', description: 'Applies a theme and remembers it.' },
    { name: 'restore(themes?, storageKey?)', type: 'void', description: 'Brings back the theme of the last visit. The button does it; call it at start if the button shows later.' },
  ];
}
