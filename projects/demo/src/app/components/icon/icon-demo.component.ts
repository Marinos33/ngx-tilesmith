import { Component, computed, signal } from '@angular/core';
import { TILESMITH_ICONS, TilesmithEmptyStateComponent, TilesmithIconComponent, TilesmithTextFieldComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-icon-demo',
  imports: [ApiTableComponent, TilesmithEmptyStateComponent, TilesmithIconComponent, TilesmithTextFieldComponent],
  templateUrl: './icon-demo.component.html',
})
export class IconDemoComponent {
  protected readonly names = Object.keys(TILESMITH_ICONS).sort();
  protected readonly search = signal('');
  protected readonly found = computed(() => {
    const words = this.search().toLowerCase().split(/[\s_]+/).filter(Boolean);
    return this.names.filter((name) => words.every((word) => name.includes(word)));
  });

  protected readonly usage = `<ngx-tilesmith-icon name="search" />

// app.config.ts: add your own, or replace one everywhere
provideTilesmithIcons({
  paths: { rocket: 'M12 3l5 7v8H7v-8z' },
  fontClass: 'material-icons-outlined', // for any name without a path
});`;

  protected readonly inputs: ApiRow[] = [
    { name: 'name', type: 'string', description: 'Required. A name of the set, one you provided, or a ligature of the icon font.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-icon-size', default: '20px', description: 'Size, set on the icon or any parent.' },
    { name: '--ngx-tilesmith-icon-stroke', default: '2', description: 'Thickness of the lines of the drawn icons.' },
  ];
}
