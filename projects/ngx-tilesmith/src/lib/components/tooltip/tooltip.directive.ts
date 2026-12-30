import { AriaDescriber } from '@angular/cdk/a11y';
import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, WritableSignal, effect, inject, input, signal } from '@angular/core';

export type TilesmithTooltipPosition = 'below' | 'right';

/** Long enough that crossing a toolbar does not flash every tooltip on the way. */
const SHOW_DELAY_MS = 350;

const BELOW: ConnectedPosition = { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 6 };
const ABOVE: ConnectedPosition = { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -6 };
const RIGHT: ConnectedPosition = { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: 8 };
const LEFT: ConnectedPosition = { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -8 };

/** The bubble `ngxTilesmithTooltip` shows. Not meant to be used on its own. */
@Component({
    selector: 'ngx-tilesmith-tooltip',
    template: '{{ text() }}',
    styleUrl: './tooltip.component.scss',
    // Hidden from assistive technology: the directive describes the element itself.
    host: { 'aria-hidden': 'true' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithTooltipComponent {
    readonly text = signal('');
}

/** A short hint on hover and keyboard focus: `[ngxTilesmithTooltip]="'Refresh'"`. An empty text shows nothing. */
@Directive({
    selector: '[ngxTilesmithTooltip]',
    host: {
        '(mouseenter)': 'schedule()',
        '(mouseleave)': 'hide()',
        '(focusin)': 'onFocus()',
        '(focusout)': 'hide()',
        '(mousedown)': 'hide()',
        '(keydown.escape)': 'hide()',
    },
})
export class TilesmithTooltipDirective {
    private readonly overlay = inject(Overlay);
    private readonly describer = inject(AriaDescriber);
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    readonly text = input<string>('', { alias: 'ngxTilesmithTooltip' });
    readonly position = input<TilesmithTooltipPosition>('below', { alias: 'ngxTilesmithTooltipPosition' });

    private overlayRef: OverlayRef | null = null;
    /** Text of the bubble while it is shown. */
    private bubble: WritableSignal<string> | null = null;
    private timer: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        effect((onCleanup) => {
            const text = this.text();
            if (!text) this.hide();
            this.bubble?.set(text);
            // Most tooltips repeat the accessible name, which would then be read twice.
            if (!text || text === this.element.getAttribute('aria-label')) return;
            this.describer.describe(this.element, text);
            onCleanup(() => this.describer.removeDescription(this.element, text));
        });
        inject(DestroyRef).onDestroy(() => this.hide());
    }

    protected schedule(): void {
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.show(), SHOW_DELAY_MS);
    }

    protected onFocus(): void {
        if (this.element.matches(':focus-visible, :has(:focus-visible)')) this.show();
    }

    protected hide(): void {
        clearTimeout(this.timer);
        this.overlayRef?.dispose();
        this.overlayRef = null;
        this.bubble = null;
    }

    private show(): void {
        if (this.overlayRef || !this.text()) return;
        this.overlayRef = this.overlay.create({
            positionStrategy: this.overlay
                .position()
                .flexibleConnectedTo(this.element)
                .withPositions(this.position() === 'right' ? [RIGHT, LEFT] : [BELOW, ABOVE])
                .withViewportMargin(8),
            scrollStrategy: this.overlay.scrollStrategies.close(),
        });
        // A tooltip must never catch the pointer, nor a click meant for what lies under it.
        this.overlayRef.overlayElement.style.pointerEvents = 'none';
        this.bubble = this.overlayRef.attach(new ComponentPortal(TilesmithTooltipComponent)).instance.text;
        this.bubble.set(this.text());
    }
}
