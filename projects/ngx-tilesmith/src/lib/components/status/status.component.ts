import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** How much of the disc is filled: how far along something is, readable without the colour. */
export type TilesmithStatusFill = 'full' | 'half' | 'quarter' | 'empty';

export type TilesmithStatusTone = 'primary' | 'accent' | 'danger' | 'neutral';

/**
 * A state in one word, with a disc cut in quarters: `<ngx-tilesmith-status fill="half" tone="accent">Pending</ngx-tilesmith-status>`.
 * The disc is decorative, so the text must name the state.
 */
@Component({
    selector: 'ngx-tilesmith-status',
    template: '<span class="status-mark" aria-hidden="true"></span><span class="status-text"><ng-content /></span>',
    styleUrl: './status.component.scss',
    host: {
        '[attr.data-fill]': 'fill()',
        '[attr.data-tone]': 'tone()',
        '[style.--ngx-tilesmith-status-color]': 'color() || null',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithStatusComponent {
    readonly fill = input<TilesmithStatusFill>('full');
    readonly tone = input<TilesmithStatusTone>('primary');
    /** Any CSS colour, in place of the tone's. */
    readonly color = input<string>('');
}
