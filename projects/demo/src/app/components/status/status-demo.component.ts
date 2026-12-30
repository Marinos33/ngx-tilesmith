import { Component } from '@angular/core';
import { TilesmithStatusComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-status-demo',
  imports: [ApiTableComponent, TilesmithStatusComponent],
  templateUrl: './status-demo.component.html',
})
export class StatusDemoComponent {
  protected readonly usage = `<ngx-tilesmith-status fill="half" tone="accent">Pending</ngx-tilesmith-status>
<ngx-tilesmith-status color="#0b6b57">Archived</ngx-tilesmith-status>`;

  protected readonly inputs: ApiRow[] = [
    { name: 'fill', type: "'full' | 'half' | 'quarter' | 'empty'", default: "'full'", description: 'How much of the disc is filled.' },
    { name: 'tone', type: "'primary' | 'accent' | 'danger' | 'neutral'", default: "'primary'", description: 'Colour, from the theme.' },
    { name: 'color', type: 'string', default: "''", description: "Any CSS colour, in place of the tone's." },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-status-size', default: '18px', description: 'Size of the disc.' },
    { name: '--ngx-tilesmith-status-track', default: 'the selected colour', description: 'The part that is not filled.' },
    { name: '--ngx-tilesmith-status-primary', default: 'the primary colour', description: 'Primary tone. Same for -accent, -danger and -neutral.' },
  ];
}
