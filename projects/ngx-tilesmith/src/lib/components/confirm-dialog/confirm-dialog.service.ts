import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, map } from 'rxjs';

import { TilesmithDialog } from '../dialog/dialog.service';
import { ConfirmDialogComponent } from './confirm-dialog.component';
import { TilesmithConfirmConfig } from './confirm-dialog.model';

let nextId = 0;

/**
 * Asks the user to confirm something: `if (await confirm.ask({ title, message, danger: true })) ...`.
 * Dismissing the dialog (Escape, backdrop, Cancel) always answers `false`, so it never passes for consent.
 */
@Injectable({ providedIn: 'root' })
export class TilesmithConfirm {
    private readonly dialog = inject(TilesmithDialog);

    /** Resolves `true` only if the confirm button was pressed. */
    ask(config: TilesmithConfirmConfig): Promise<boolean> {
        return firstValueFrom(this.open(config));
    }

    /** Same thing as an observable, for RxJS pipelines. Emits once, then completes. */
    ask$(config: TilesmithConfirmConfig): Observable<boolean> {
        return this.open(config);
    }

    private open(config: TilesmithConfirmConfig): Observable<boolean> {
        const messageId = config.message ? `ngx-tilesmith-confirm-message-${nextId++}` : undefined;
        const ref = this.dialog.open<ConfirmDialogComponent, boolean, TilesmithConfirmConfig>(ConfirmDialogComponent, {
            data: { ...config, messageId } as TilesmithConfirmConfig,
            width: '440px',
            // A selector, not `'dialog'` or `'first-tabbable'`: `'dialog'` focuses the container and skips
            // the buttons, leaving a destructive dialog without a focused Cancel.
            autoFocus: config.danger ? '.confirm-cancel' : '.confirm-accept',
            // The heading is a plain `h2`, so nothing gives the panel an
            // `aria-labelledby`: without this it is an unnamed dialog.
            ariaLabel: config.title,
            ariaDescribedBy: messageId,
            panelClass: 'ngx-tilesmith-confirm-panel',
        });

        // `undefined` means dismissed — Escape or the backdrop. Never a yes.
        return ref.afterClosed().pipe(map((result) => result === true));
    }
}
