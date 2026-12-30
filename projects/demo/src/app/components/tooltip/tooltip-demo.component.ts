import { Component } from '@angular/core';
import { TilesmithButtonComponent, TilesmithIconComponent, TilesmithTooltipDirective } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-tooltip-demo',
  imports: [ApiTableComponent, TilesmithButtonComponent, TilesmithIconComponent, TilesmithTooltipDirective],
  templateUrl: './tooltip-demo.component.html',
})
export class TooltipDemoComponent {
  protected readonly usage = `<button type="button" ngxTilesmithTooltip="Sends it to the client too">Validate</button>
<button type="button" [ngxTilesmithTooltip]="collapsed() ? item.name : ''">...</button>`;

  protected readonly inputs: ApiRow[] = [
    { name: 'ngxTilesmithTooltip', type: 'string', default: "''", description: 'The text. Empty shows nothing.' },
    { name: 'ngxTilesmithTooltipPosition', type: "'below' | 'right'", default: "'below'", description: 'Preferred side. It flips when there is no room.' },
  ];
}
