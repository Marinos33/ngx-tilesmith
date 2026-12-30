import { Component, computed, signal } from '@angular/core';
import { TilesmithCheckboxComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-checkbox-demo',
  imports: [ApiTableComponent, TilesmithCheckboxComponent],
  templateUrl: './checkbox-demo.component.html',
})
export class CheckboxDemoComponent {
  protected readonly invoices = signal(true);
  protected readonly quotes = signal(false);
  protected readonly terms = signal(false);

  protected readonly all = computed(() => this.invoices() && this.quotes());
  protected readonly some = computed(() => this.invoices() !== this.quotes());

  protected setAll(checked: boolean): void {
    this.invoices.set(checked);
    this.quotes.set(checked);
  }

  protected readonly usage = `<ngx-tilesmith-checkbox [(checked)]="agreed">I accept the terms</ngx-tilesmith-checkbox>
<ngx-tilesmith-checkbox formControlName="newsletter" hint="Once a month.">Newsletter</ngx-tilesmith-checkbox>`;

  protected readonly inputs: ApiRow[] = [
    { name: 'checked', type: 'boolean', default: 'false', description: 'Ticked or not, two-way: [(checked)].' },
    { name: 'indeterminate', type: 'boolean', default: 'false', description: 'Shows the partial state: some of what it stands for is ticked.' },
    { name: 'ariaLabel', type: 'string', default: "''", description: 'Accessible name when there is no text beside the box.' },
    { name: 'hint', type: 'string', default: "''", description: 'One line of help under the field.' },
    { name: 'error', type: 'string', default: "''", description: 'What is wrong, in place of the hint. The field is marked invalid as long as it is not empty.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the field. A disabled form control does it too.' },
  ];
}
