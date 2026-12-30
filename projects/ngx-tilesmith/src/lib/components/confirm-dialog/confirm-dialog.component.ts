import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TilesmithButtonComponent } from '../button/button.component';
import { TILESMITH_DIALOG_DATA, TilesmithDialogRef } from '../dialog/dialog-ref';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithConfirmConfig, DEFAULT_CONFIRM_CONFIG } from './confirm-dialog.model';

/**
 * The dialog `TilesmithConfirm` opens. You normally never reference this directly —
 * inject the service and call `ask()`.
 */
@Component({
    selector: 'ngx-tilesmith-confirm-dialog',
    imports: [TilesmithButtonComponent, TilesmithIconComponent],
    templateUrl: './confirm-dialog.component.html',
    styleUrl: './confirm-dialog.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
    private readonly dialogRef = inject<TilesmithDialogRef<ConfirmDialogComponent, boolean>>(TilesmithDialogRef);
    protected readonly data = inject<TilesmithConfirmConfig & { messageId?: string }>(TILESMITH_DIALOG_DATA);

    protected readonly isDanger = this.data.danger === true;

    protected readonly confirmLabel =
        this.data.confirmLabel ??
        (this.isDanger ? DEFAULT_CONFIRM_CONFIG.dangerConfirmLabel : DEFAULT_CONFIRM_CONFIG.confirmLabel);

    protected readonly cancelLabel = this.data.cancelLabel ?? DEFAULT_CONFIRM_CONFIG.cancelLabel;

    protected readonly icon =
        this.data.icon ?? (this.isDanger ? DEFAULT_CONFIRM_CONFIG.dangerIcon : DEFAULT_CONFIRM_CONFIG.icon);

    protected confirm(): void {
        this.dialogRef.close(true);
    }

    protected cancel(): void {
        this.dialogRef.close(false);
    }
}
