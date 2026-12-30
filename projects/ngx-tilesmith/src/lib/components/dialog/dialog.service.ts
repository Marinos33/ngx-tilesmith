import { Dialog } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';

import { TilesmithDialogContainerComponent } from './dialog-container.component';
import { TILESMITH_DIALOG_DATA, TilesmithDialogRef } from './dialog-ref';
import { TILESMITH_DIALOG_PANEL_CLASS, TILESMITH_DIALOG_WIDTHS, TilesmithDialogConfig } from './dialog.model';

/**
 * Opens a component, wrapped in `ngx-tilesmith-dialog`, in a modal: three widths, a viewport cap, managed focus.
 * `openForResult()` resolves to `undefined` on dismissal, so it can never be read as a result.
 * For a yes/no question use `TilesmithConfirm` instead.
 */
@Injectable({ providedIn: 'root' })
export class TilesmithDialog {
    private readonly dialog = inject(Dialog);

    /**
     * Opens `component` and hands back its `TilesmithDialogRef`, for the cases that
     * need the ref itself — closing from outside, `backdropClick()`, and so on.
     */
    open<C, R = unknown, D = unknown>(
        component: ComponentType<C>,
        config: TilesmithDialogConfig<D> = {}
    ): TilesmithDialogRef<C, R> {
        const size = config.size ?? 'md';
        const extraPanelClasses =
            config.panelClass === undefined
                ? []
                : Array.isArray(config.panelClass)
                  ? config.panelClass
                  : [config.panelClass];

        let opened!: TilesmithDialogRef<C, R>;
        this.dialog.open<R, D, C>(component, {
            container: TilesmithDialogContainerComponent,
            providers: (ref, _config, container) => {
                opened = new TilesmithDialogRef(ref, container as TilesmithDialogContainerComponent);
                return [
                    { provide: TilesmithDialogRef, useValue: opened },
                    { provide: TILESMITH_DIALOG_DATA, useValue: config.data ?? null },
                ];
            },
            backdropClass: 'cdk-overlay-dark-backdrop',
            width: config.width ?? TILESMITH_DIALOG_WIDTHS[size],
            // The cap is what keeps a `lg` dialog usable on a phone: the width
            // above is a preference, this is the limit.
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: 'calc(100dvh - 48px)',
            // `'first-tabbable'` rather than `'dialog'`: parking focus on the
            // container leaves a form dialog with nothing focused, so the first
            // keystroke goes nowhere.
            autoFocus: config.autoFocus ?? 'first-tabbable',
            restoreFocus: config.restoreFocus ?? true,
            disableClose: config.disableClose ?? false,
            injector: config.injector,
            viewContainerRef: config.viewContainerRef,
            ariaLabel: config.ariaLabel,
            ariaDescribedBy: config.ariaDescribedBy,
            panelClass: [TILESMITH_DIALOG_PANEL_CLASS, ...extraPanelClasses],
        });
        return opened;
    }

    /**
     * Same thing, resolved to what the dialog closed with. `undefined` means
     * dismissed.
     */
    openForResult<C, R = unknown, D = unknown>(
        component: ComponentType<C>,
        config: TilesmithDialogConfig<D> = {}
    ): Promise<R | undefined> {
        return firstValueFrom(this.open<C, R, D>(component, config).afterClosed());
    }

    /** Same again as an observable, for RxJS pipelines. Emits once, then completes. */
    openForResult$<C, R = unknown, D = unknown>(
        component: ComponentType<C>,
        config: TilesmithDialogConfig<D> = {}
    ): Observable<R | undefined> {
        return this.open<C, R, D>(component, config).afterClosed();
    }

    /**
     * Closes every open dialog, including any `TilesmithConfirm` ones — they share
     * the same CDK `Dialog`. Meant for route changes and logout, not for
     * closing the dialog you just opened.
     */
    closeAll(): void {
        this.dialog.closeAll();
    }
}
