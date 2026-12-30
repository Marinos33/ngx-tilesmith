import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { TilesmithTextFieldComponent } from 'ngx-tilesmith';
import { ApiRow, ApiTableComponent } from '../shared/api-table.component';

@Component({
  selector: 'app-text-field-demo',
  imports: [ApiTableComponent, TilesmithTextFieldComponent, ReactiveFormsModule],
  templateUrl: './text-field-demo.component.html',
})
export class TextFieldDemoComponent {
  protected readonly name = signal('');
  protected readonly note = signal('');
  protected readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] });

  protected readonly usage = `<ngx-tilesmith-text-field label="Name" [(value)]="name" />

<ngx-tilesmith-text-field
  label="Billing email"
  type="email"
  [formControl]="email"
  [error]="email.touched && email.invalid ? 'Enter an address such as name@example.com.' : ''"
/>

<ngx-tilesmith-text-field label="Note" [multiline]="true" [rows]="4" [(value)]="note" />`;

  protected readonly inputs: ApiRow[] = [
    { name: 'value', type: 'string', default: "''", description: 'The text, two-way: [(value)]. Always a string, also with type="number".' },
    { name: 'label', type: 'string', default: "''", description: 'Label above the field.' },
    { name: 'ariaLabel', type: 'string', default: "''", description: 'Accessible name when there is no visible label.' },
    { name: 'type', type: "'text' | 'email' | 'password' | 'number' | 'search' | 'tel' | 'url'", default: "'text'", description: 'Native type, which also picks the keyboard of a phone.' },
    { name: 'placeholder', type: 'string', default: "''", description: 'An example. Not a replacement for the label.' },
    { name: 'hint', type: 'string', default: "''", description: 'One line of help under the field.' },
    { name: 'error', type: 'string', default: "''", description: 'What is wrong, in place of the hint. The field is marked invalid as long as it is not empty.' },
    { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the field. A disabled form control does it too.' },
    { name: 'required', type: 'boolean', default: 'false', description: 'Adds the star and the native attribute. Validation stays yours.' },
    { name: 'readonly', type: 'boolean', default: 'false', description: 'Can be read and copied, not changed.' },
    { name: 'icon', type: 'string', default: "''", description: 'Icon at the start of the field.' },
    { name: 'multiline', type: 'boolean', default: 'false', description: 'A text area instead of a single line.' },
    { name: 'rows', type: 'number', default: '3', description: 'Lines a multiline field shows.' },
    { name: 'maxLength', type: 'number | null', default: 'null', description: 'Longest text that can be typed.' },
    { name: 'autocomplete', type: 'string', default: "'off'", description: 'Native attribute, such as email or current-password.' },
  ];

  protected readonly variables: ApiRow[] = [
    { name: '--ngx-tilesmith-tf-height', default: '44px', description: 'Height of a single line field.' },
  ];
}
