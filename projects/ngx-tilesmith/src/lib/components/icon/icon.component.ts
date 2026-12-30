import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TILESMITH_ICON_CONFIG, TILESMITH_ICONS } from './icon.model';

/**
 * One icon by name, sized and coloured by its parent's `font-size` and `color`. Always decorative:
 * the control around it carries the accessible name. Names come from `TILESMITH_ICONS`,
 * `provideTilesmithIcons()`, or a ligature font for anything else.
 */
@Component({
    selector: 'ngx-tilesmith-icon',
    template: `
        @if (path(); as d) {
            <svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="d" /></svg>
        } @else {
            <span [class]="fontClass">{{ name() }}</span>
        }
    `,
    styleUrl: './icon.component.scss',
    host: { 'aria-hidden': 'true' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithIconComponent {
    private readonly config = inject(TILESMITH_ICON_CONFIG, { optional: true });

    readonly name = input.required<string>();

    protected readonly fontClass = this.config?.fontClass ?? 'material-icons';
    /** Own keys only: a name such as "constructor" would find a member of every object. */
    protected readonly path = computed(() => {
        const name = this.name();
        const source = [this.config?.paths, TILESMITH_ICONS].find((icons) => icons && Object.hasOwn(icons, name));
        return source?.[name];
    });
}
