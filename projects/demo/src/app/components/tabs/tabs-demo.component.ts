import { Component, signal } from '@angular/core';
import { TilesmithTabComponent, TilesmithTabsComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-tabs-demo',
  imports: [ApiTableComponent, TilesmithTabComponent, TilesmithTabsComponent],
  templateUrl: './tabs-demo.component.html',
})
export class TabsDemoComponent {
  protected readonly open = signal('lines');

  protected readonly usage = `<ngx-tilesmith-tabs label="Invoice" [(selected)]="open">
  <ngx-tilesmith-tab label="Lines" value="lines" [badge]="3">...</ngx-tilesmith-tab>
  <ngx-tilesmith-tab label="Client" value="client" icon="person">...</ngx-tilesmith-tab>
</ngx-tilesmith-tabs>`;

  protected readonly inputs: ApiRow[] = [
    { name: 'label', type: 'string', description: 'Required. Accessible name of the row of tabs.' },
    { name: 'selected', type: 'string', default: "''", description: 'Value of the open tab, two-way: [(selected)]. The first enabled tab when empty or unknown.' },
  ];

  protected readonly tabInputs: ApiRow[] = [
    { name: 'label', type: 'string', description: 'Required. Text of the tab.' },
    { name: 'value', type: 'string', default: 'its position', description: "What selected holds while this tab is open: '0', '1' and so on when left out." },
    { name: 'icon', type: 'string', default: "''", description: 'Icon before the text.' },
    { name: 'badge', type: 'string | number', default: 'undefined', description: 'Count or short label after the text.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: "Can't be opened." },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-tabs-radius', default: '0 14px 0 0', description: 'Corners of the open tab.' },
    { name: '--ngx-tilesmith-tabs-panel-padding', default: '20px 0 0', description: 'Space around the panel.' },
  ];
}
