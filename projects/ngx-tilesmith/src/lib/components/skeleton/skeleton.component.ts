import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Shape of each placeholder bar. */
export type TilesmithSkeletonVariant = 'text' | 'rect' | 'circle';

export type TilesmithSkeletonAnimation = 'shimmer' | 'pulse' | 'none';

/**
 * What a list, table or panel shows while loading: the shape of the coming content, so nothing jumps.
 * A primitive, not layout presets: compose a row from a `circle` and a couple of `text` bars.
 * Announced once as a single "Loading…" status; the bars are hidden from assistive tech.
 */
@Component({
    selector: 'ngx-tilesmith-skeleton',
    templateUrl: './skeleton.component.html',
    styleUrl: './skeleton.component.scss',
    host: {
        role: 'status',
        'aria-busy': 'true',
        '[attr.aria-label]': 'ariaLabel()',
        '[class]': 'hostClass()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithSkeletonComponent {
    readonly variant = input<TilesmithSkeletonVariant>('text');
    /** Number of bars to stack. Values below 1, or not a number, render a single bar. */
    readonly count = input<number>(1);
    /** Any CSS length. Defaults to the full width, or to `height` for a circle. */
    readonly width = input<string>('');
    readonly height = input<string>('');
    /** Space between stacked bars. */
    readonly gap = input<string>('10px');
    /** Overrides the corner radius the variant would use. */
    readonly radius = input<string>('');
    readonly animation = input<TilesmithSkeletonAnimation>('shimmer');
    /**
     * Width of the last bar when several `text` bars are stacked. A paragraph
     * ends mid-line, so a stack of equal bars reads as a solid block instead of
     * as text.
     */
    readonly lastLineWidth = input<string>('60%');
    /** Announced once while the placeholder is on screen. */
    readonly ariaLabel = input<string>('Loading…');

    readonly bars = computed(() => Array.from({ length: Math.max(1, Math.trunc(this.count()) || 1) }, (_, i) => i));

    readonly hostClass = computed(() => `is-${this.variant()} anim-${this.animation()}`);

    /** Only a stack of text bars gets the shortened final line. */
    readonly shortensLastBar = computed(() => this.variant() === 'text' && this.bars().length > 1);

    barWidth(index: number): string {
        if (this.shortensLastBar() && index === this.bars().length - 1) return this.lastLineWidth();
        // A circle given only a `height` keeps its proportions.
        return this.width() || (this.variant() === 'circle' ? this.height() : '');
    }
}
