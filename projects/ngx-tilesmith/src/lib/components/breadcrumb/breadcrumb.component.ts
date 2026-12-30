import { BreakpointObserver } from '@angular/cdk/layout';
import { CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { map } from 'rxjs';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithMenuComponent } from '../menu/menu.component';
import { TilesmithBreadcrumbItem } from './breadcrumb.model';

/**
 * A page-location trail: `Home › Deliveries › Results`. Each item carries a `route`, or an `action`
 * for steps that are not pages. `disabled` freezes the whole trail while something loads.
 */
@Component({
    selector: 'ngx-tilesmith-breadcrumb',
    imports: [CdkMenuItem, CdkMenuTrigger, RouterModule, TilesmithIconComponent, TilesmithMenuComponent],
    templateUrl: './breadcrumb.component.html',
    styleUrl: './breadcrumb.component.scss',
    host: { '[class.is-bordered]': 'bordered()' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithBreadcrumbComponent {
    /** The steps, in order. The last one is usually `active`. */
    readonly items = input.required<TilesmithBreadcrumbItem[]>();

    /** Freezes every step, e.g. while the page is loading. */
    readonly disabled = input<boolean>(false);

    /**
     * Draws the bar's own border and rounded corners. Turn it off when the trail sits inside a
     * card that already has a frame of its own.
     */
    readonly bordered = input<boolean>(true);

    /** Accessible name of the navigation landmark. */
    readonly ariaLabel = input<string>('Breadcrumb');

    /** On mobile, folds the steps between the first and the last into a "…" menu, so the trail keeps to one line. */
    readonly collapseOnMobile = input<boolean>(true);

    /** Accessible name of the "…" button. */
    readonly moreLabel = input<string>('Show hidden steps');

    private readonly isMobile = toSignal(
        inject(BreakpointObserver).observe('(max-width: 600px)').pipe(map((state) => state.matches)),
        { initialValue: false },
    );

    /** The steps folded away. A single one would take as much room as the button. */
    protected readonly hidden = computed(() =>
        this.collapseOnMobile() && this.isMobile() && this.items().length > 3 ? this.items().slice(1, -1) : [],
    );

    protected readonly visible = computed(() => {
        const items = this.items();
        return this.hidden().length > 0 ? [items[0], items[items.length - 1]] : items;
    });

    /** Runs the step's `action` unless the step or the whole trail is disabled. */
    onItemClick(item: TilesmithBreadcrumbItem): void {
        if (item.disabled || this.disabled()) {
            return;
        }
        item.action?.();
    }

    /** A step is a link or button only when it leads somewhere and nothing blocks it. */
    isClickable(item: TilesmithBreadcrumbItem): boolean {
        if (item.clickable === false) {
            return false;
        }
        return !item.disabled && !this.disabled() && !item.active && (!!item.route || !!item.action);
    }
}
