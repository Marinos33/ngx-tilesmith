import { ChangeDetectionStrategy, Component, ElementRef, afterRenderEffect, inject } from '@angular/core';
import { TilesmithIconComponent } from '../icon/icon.component';

import { TilesmithToast, ToastRecord } from './toast.service';

/**
 * Renders the toast stack inside the CDK overlay. Created by `TilesmithToast` when
 * the first toast appears and torn down when the last one goes, so an app that
 * never notifies pays nothing for this.
 */
@Component({
    selector: 'ngx-tilesmith-toast-host',
    imports: [TilesmithIconComponent],
    templateUrl: './toast-host.component.html',
    styleUrl: './toast-host.component.scss',
    host: {
        // The stack is a landmark so a screen-reader user can navigate back to
        // messages that are still up, rather than only hearing them once.
        role: 'region',
        '[attr.aria-label]': 'toasts.labels.region',
        '[class]': '"ngx-tilesmith-toast-host pos-" + toasts.position',
        '(pointerenter)': 'hold({ hovered: true })',
        '(pointerleave)': 'hold({ hovered: false })',
        '(focusin)': 'hold({ focused: true })',
        '(focusout)': 'onFocusOut($event)',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastHostComponent {
    protected readonly toasts = inject(TilesmithToast);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private held = { hovered: false, focused: false };

    constructor() {
        // A toast removed under the pointer or with the focus in it may send no leave event.
        afterRenderEffect(() => {
            this.toasts.toasts();
            this.hold({
                hovered: this.held.hovered && this.host.matches(':hover'),
                focused: this.held.focused && this.host.contains(this.host.ownerDocument.activeElement),
            });
        });
    }

    protected hold(change: Partial<typeof this.held>): void {
        this.held = { ...this.held, ...change };
        this.toasts.setPaused(this.held.hovered || this.held.focused);
    }

    protected onFocusOut(event: FocusEvent): void {
        this.hold({ focused: this.host.contains(event.relatedTarget as Node | null) });
    }

    /**
     * Errors and warnings interrupt (`alert`, assertive); confirmations and
     * information wait their turn (`status`, polite). Announcing a save
     * confirmation assertively would cut across whatever the person is reading.
     */
    protected roleFor(record: ToastRecord): 'alert' | 'status' {
        return record.config.type === 'error' || record.config.type === 'warning' ? 'alert' : 'status';
    }

    protected trackById(_index: number, record: ToastRecord): number {
        return record.id;
    }
}
