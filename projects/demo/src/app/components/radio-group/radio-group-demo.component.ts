import { Component, signal } from '@angular/core';
import { TilesmithRadioGroupComponent, TilesmithRadioOption } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-radio-group-demo',
  imports: [ApiTableComponent, TilesmithRadioGroupComponent],
  templateUrl: './radio-group-demo.component.html',
})
export class RadioGroupDemoComponent {
  protected readonly deliveries: TilesmithRadioOption<string>[] = [
    { value: 'email', label: 'Email', description: 'Within a minute' },
    { value: 'post', label: 'Post', description: 'Two working days' },
    { value: 'courier', label: 'Courier', description: 'Not available for this client', disabled: true },
  ];
  protected readonly delivery = signal<string | null>('email');

  protected readonly priorities: TilesmithRadioOption<number>[] = [
    { value: 1, label: 'High' },
    { value: 2, label: 'Normal' },
    { value: 3, label: 'Low' },
  ];
  protected readonly priority = signal<number | null>(2);

  protected readonly usage = `readonly deliveries: TilesmithRadioOption<string>[] = [
  { value: 'email', label: 'Email', description: 'Within a minute' },
  { value: 'post', label: 'Post' },
];

<ngx-tilesmith-radio-group label="Delivery" [options]="deliveries" [(value)]="delivery" />`;

  protected readonly inputs: ApiRow[] = [
    { name: 'options', type: 'TilesmithRadioOption<T>[]', description: 'Required. Each has a value and a label, and may have a description and disabled.' },
    { name: 'label', type: 'string', description: 'Required. The question the choices answer.' },
    { name: 'value', type: 'T | null', default: 'null', description: 'Value of the picked option, two-way: [(value)].' },
    { name: 'layout', type: "'column' | 'row'", default: "'column'", description: 'Side by side for short labels. Wraps on a small screen.' },
    { name: 'required', type: 'boolean', default: 'false', description: 'Adds the star and announces it. Validation stays yours.' },
    { name: 'hint', type: 'string', default: "''", description: 'One line of help under the field.' },
    { name: 'error', type: 'string', default: "''", description: 'What is wrong, in place of the hint. The field is marked invalid as long as it is not empty.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the field. A disabled form control does it too.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-radius-radio', default: '100% 0 0 0', description: 'Shape of the picked button. 50% keeps it round.' },
  ];
}
