import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TilesmithButtonComponent } from '../button/button.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithPatternComponent } from '../pattern/pattern.component';

/**
 * What a list, table or panel shows when it has nothing to show: an icon, a heading, an explanation
 * and, where there is one, the action that fills it (`actionLabel`, `(action)`).
 * Projected content replaces the built-in action row, for cases that need more than one button.
 */
@Component({
    selector: 'ngx-tilesmith-empty-state',
    imports: [TilesmithButtonComponent, TilesmithIconComponent, TilesmithPatternComponent],
    templateUrl: './empty-state.component.html',
    styleUrl: './empty-state.component.scss',
    host: { '[class.is-compact]': 'compact()' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithEmptyStateComponent {
    /** Icon name, see `ngx-tilesmith-icon`. Pass `''` to render none. */
    readonly icon = input<string>('inbox');
    /** A few tiles of the pattern in place of the icon, for a page that is empty as a whole. */
    readonly pattern = input<boolean>(false);
    readonly title = input.required<string>();
    /** One sentence on why it is empty and what would change that. */
    readonly message = input<string>('');
    /** Renders the action button when set. */
    readonly actionLabel = input<string>('');
    readonly actionIcon = input<string>('');
    /**
     * Tighter spacing and a smaller icon, for an empty state inside a table or
     * a card rather than filling a page.
     */
    readonly compact = input<boolean>(false);

    readonly action = output<void>();

    readonly hasAction = computed(() => this.actionLabel().length > 0);
}
