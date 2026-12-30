import { Component, signal } from '@angular/core';
import { TilesmithSwitchComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-switch-demo',
  imports: [ApiTableComponent, TilesmithSwitchComponent],
  templateUrl: './switch-demo.component.html',
})
export class SwitchDemoComponent {
  protected readonly reminders = signal(true);
  protected readonly copies = signal(false);

  protected readonly usage = `<ngx-tilesmith-switch [(checked)]="reminders">Send reminders</ngx-tilesmith-switch>
<ngx-tilesmith-switch formControlName="copies" hint="At your own address.">Send me a copy</ngx-tilesmith-switch>`;

  protected readonly inputs: ApiRow[] = [
    { name: 'checked', type: 'boolean', default: 'false', description: 'On or off, two-way: [(checked)].' },
    { name: 'ariaLabel', type: 'string', default: "''", description: 'Accessible name when there is no text beside the switch.' },
    { name: 'hint', type: 'string', default: "''", description: 'One line of help under the field.' },
    { name: 'error', type: 'string', default: "''", description: 'What is wrong, in place of the hint. The field is marked invalid as long as it is not empty.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the field. A disabled form control does it too.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-radius-switch', default: '0 0 12px 0', description: 'Corners once it is on.' },
    { name: '--ngx-tilesmith-switch-thumb', default: 'the accent (light theme)', description: 'Colour of the sliding tile once it is on.' },
  ];
}
