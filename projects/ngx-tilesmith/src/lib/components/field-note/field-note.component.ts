import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The line under a field: its error if it has one, its hint otherwise. Internal: reads the theme tokens of the field around it. */
@Component({
    selector: 'ngx-tilesmith-field-note',
    template: `
        @if (error() || hint(); as text) {
            <p [id]="noteId()" [class.is-error]="error()">{{ text }}</p>
        }
    `,
    styleUrl: './field-note.component.scss',
    // Always there, so that an error is read out when it appears.
    host: { 'aria-live': 'polite' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithFieldNoteComponent {
    readonly noteId = input.required<string>();
    readonly hint = input<string>('');
    readonly error = input<string>('');
}
