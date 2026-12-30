import { ChangeDetectionStrategy, Component, Directive, contentChild, effect, inject, input, output } from '@angular/core';
import { TilesmithButtonComponent } from '../button/button.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithDialogRef } from './dialog-ref';

let nextId = 0;

/**
 * Marks the footer row of an `ngx-tilesmith-dialog`: `<div ngxTilesmithDialogActions>` with the buttons.
 * They land under the body, right-aligned, with the divider above them.
 */
@Directive({
    selector: '[ngxTilesmithDialogActions]',
})
export class TilesmithDialogActionsDirective {}

/**
 * The frame of a modal whose content you write: title row, scrolling body, footer for the buttons.
 * Wrap your component's template in `ngx-tilesmith-dialog` and open it with `TilesmithDialog`.
 * Placed straight in a page, it reports the close button through `(closed)`.
 */
@Component({
    selector: 'ngx-tilesmith-dialog',
    imports: [TilesmithButtonComponent, TilesmithIconComponent],
    templateUrl: './dialog.component.html',
    styleUrl: './dialog.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithDialogComponent {
    // Optional so the same frame renders inline. Outside a dialog there is
    // nothing to close, and `(closed)` is the only thing that fires.
    private readonly dialogRef = inject(TilesmithDialogRef, { optional: true });

    /** Names the dialog for screen readers as well as heading it. */
    readonly title = input<string>('');
    /** Level of the title in the outline of the page. */
    readonly headingLevel = input<number>(2);
    /** One line under the title: scope, consequences, who else sees this. */
    readonly subtitle = input<string>('');
    /** Icon name, see `ngx-tilesmith-icon`. Pass `''` for none. */
    readonly icon = input<string>('');
    /** Shows the close button in the header. */
    readonly closable = input<boolean>(true);
    /** Accessible name of the close button. */
    readonly closeLabel = input<string>('Close');
    /**
     * Rules between the header, the body and the footer. They tell you the body
     * is a scroll area before you scroll it, so a long form does not look
     * truncated.
     */
    readonly dividers = input<boolean>(true);

    /**
     * The close button was pressed. Inside a dialog the panel closes with no
     * result either way — handle this only to react, not to close.
     */
    readonly closed = output<void>();

    protected readonly actions = contentChild(TilesmithDialogActionsDirective);

    protected readonly titleId = `ngx-tilesmith-dialog-title-${nextId++}`;

    constructor() {
        effect((onCleanup) => {
            if (!this.title() || !this.dialogRef) return;
            let undo: (() => void) | undefined;
            let cancelled = false;
            // The panel around this one has already been checked: name it once the pass is over.
            void Promise.resolve().then(() => {
                if (!cancelled) undo = this.dialogRef?._labelWith(this.titleId);
            });
            onCleanup(() => {
                cancelled = true;
                undo?.();
            });
        });
    }

    protected close(): void {
        this.closed.emit();
        this.dialogRef?.close();
    }
}
