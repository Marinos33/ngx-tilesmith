import { Component, signal } from '@angular/core';
import { TilesmithButtonComponent, TilesmithIconComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-button-demo',
  imports: [ApiTableComponent, TilesmithButtonComponent, TilesmithIconComponent],
  templateUrl: './button-demo.component.html',
})
export class ButtonDemoComponent {
  protected readonly saving = signal(false);
  protected readonly saves = signal(0);

  protected save(): void {
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.saves.update((n) => n + 1);
    }, 1200);
  }

  protected readonly usage = `<button type="button" ngxTilesmithButton="outline" (click)="cancel()">Cancel</button>
<button type="submit" ngxTilesmithButton [loading]="saving()">Save</button>
<a ngxTilesmithButton="text" routerLink="/invoices">All invoices</a>`;

  protected readonly inputs: ApiRow[] = [
    { name: 'ngxTilesmithButton', type: "'solid' | 'outline' | 'text' | 'icon'", default: "'solid'", description: 'Weight of the button. The bare attribute means solid. An icon button needs an aria-label.' },
    { name: 'danger', type: 'boolean', default: 'false', description: 'Colours it as a destructive action.' },
    { name: 'loading', type: 'boolean', default: 'false', description: 'Shows progress in place of the content and ignores clicks, without losing the focus.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-radius-button', default: '0 0 14px 0', description: 'Corners, any border-radius value.' },
    { name: '--ngx-tilesmith-radius-button-hover', default: '0 0 22px 0', description: 'Corners on hover. Follows the one above when only that one is set.' },
  ];
}
