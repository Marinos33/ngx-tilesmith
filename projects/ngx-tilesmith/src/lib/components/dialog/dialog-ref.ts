import { DialogRef } from '@angular/cdk/dialog';
import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import type { TilesmithDialogContainerComponent } from './dialog-container.component';

/** The `data` a dialog was opened with: `inject<MyData>(TILESMITH_DIALOG_DATA)`. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the caller names the type when injecting
export const TILESMITH_DIALOG_DATA = new InjectionToken<any>('TILESMITH_DIALOG_DATA');

/** An open dialog. The opened component injects it to close itself: `inject(TilesmithDialogRef).close(result)`. */
export class TilesmithDialogRef<C = unknown, R = unknown> {
    constructor(
        private readonly ref: DialogRef<R, C>,
        private readonly container: TilesmithDialogContainerComponent,
    ) {}

    get componentInstance(): C | null {
        return this.ref.componentInstance;
    }

    /** Whether Escape and the backdrop are ignored. */
    get disableClose(): boolean {
        return this.ref.disableClose ?? false;
    }

    set disableClose(value: boolean) {
        this.ref.disableClose = value;
    }

    close(result?: R): void {
        this.ref.close(result);
    }

    /** Emits the result once, `undefined` when dismissed, then completes. */
    afterClosed(): Observable<R | undefined> {
        return this.ref.closed;
    }

    backdropClick(): Observable<MouseEvent> {
        return this.ref.backdropClick;
    }

    keydownEvents(): Observable<KeyboardEvent> {
        return this.ref.keydownEvents;
    }

    /** @internal Names the dialog with the element of this id; call the result to undo it. */
    _labelWith(id: string): () => void {
        this.container._addAriaLabelledBy(id);
        return () => this.container._removeAriaLabelledBy(id);
    }
}
