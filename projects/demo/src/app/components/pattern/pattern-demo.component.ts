import { Component, signal } from '@angular/core';
import { TilesmithButtonComponent, TilesmithPatternComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-pattern-demo',
  imports: [ApiTableComponent, TilesmithButtonComponent, TilesmithPatternComponent],
  templateUrl: './pattern-demo.component.html',
})
export class PatternDemoComponent {
  protected readonly seed = signal(7);

  protected shuffle(): void {
    this.seed.update((seed) => seed + 1);
  }

  protected readonly usage = `<ngx-tilesmith-pattern [rows]="3" [tileSize]="40" [seed]="12" />

/* In your colours */
:root {
  --ngx-tilesmith-pattern-1: #0b6b57;
  --ngx-tilesmith-pattern-2: #f2b134;
}`;

  protected readonly inputs: ApiRow[] = [
    { name: 'rows', type: 'number', default: '2', description: 'Rows of tiles.' },
    { name: 'columns', type: 'number', default: '10', description: 'Tiles before the band repeats itself.' },
    { name: 'tileSize', type: 'number', default: '30', description: 'Side of a tile, in pixels.' },
    { name: 'seed', type: 'number', default: '7', description: 'Another number gives another arrangement.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-pattern-1', default: 'the primary colour', description: 'First colour.' },
    { name: '--ngx-tilesmith-pattern-2', default: 'the accent', description: 'Second colour.' },
    { name: '--ngx-tilesmith-pattern-3', default: '#f04a2a', description: 'Third colour.' },
    { name: '--ngx-tilesmith-pattern-4', default: '#8fd0ff', description: 'Fourth colour.' },
    { name: '--ngx-tilesmith-pattern-bg', default: 'transparent', description: 'Behind the tiles.' },
  ];
}
