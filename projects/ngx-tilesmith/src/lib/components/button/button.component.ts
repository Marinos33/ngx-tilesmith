import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input } from '@angular/core';

/** `solid` for the main action, `outline` beside it, `text` for the quietest, `icon` for a lone icon. */
export type TilesmithButtonVariant = 'solid' | 'outline' | 'text' | 'icon';

/**
 * The library's button style on a native `<button>` or `<a>`:
 * `<button type="button" ngxTilesmithButton="outline">Cancel</button>`.
 */
@Component({
    // An attribute, unlike the other components: the element must stay a real button or link.
    // eslint-disable-next-line @angular-eslint/component-selector
    selector: 'button[ngxTilesmithButton], a[ngxTilesmithButton]',
    template: '<ng-content />@if (loading()) {<span class="button-spinner" aria-hidden="true"></span>}',
    styleUrl: './button.component.scss',
    host: {
        '[attr.data-variant]': "variant() || 'solid'",
        '[class.is-danger]': 'danger()',
        '[class.is-loading]': 'loading()',
        '[attr.aria-busy]': 'loading() || null',
        '[attr.aria-disabled]': 'loading() || null',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithButtonComponent {
    /** Empty, as in a bare `ngxTilesmithButton`, means `solid`. */
    readonly variant = input<TilesmithButtonVariant | ''>('', { alias: 'ngxTilesmithButton' });
    /** Colours the button as a destructive action. */
    readonly danger = input<boolean>(false);
    /** Work in progress: a tile turns in place of the content, the size and the focus stay, and clicks do nothing. */
    readonly loading = input<boolean>(false);

    constructor() {
        // Capturing on the element itself runs before the caller's own `(click)`, and `disabled` would lose the focus.
        const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        const block = (event: Event) => {
            if (!this.loading()) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        element.addEventListener('click', block, { capture: true });
        inject(DestroyRef).onDestroy(() => element.removeEventListener('click', block, { capture: true }));
    }
}
