import { Injector, ViewContainerRef } from '@angular/core';

/**
 * How wide the panel is. Sizes rather than free widths, so two dialogs opened
 * from different corners of an app still line up with each other.
 */
export type TilesmithDialogSize = 'sm' | 'md' | 'lg';

/** The width each size resolves to. */
export const TILESMITH_DIALOG_WIDTHS: Record<TilesmithDialogSize, string> = {
    sm: '420px',
    md: '600px',
    lg: '880px',
};

/**
 * Everything `TilesmithDialog.open()` accepts: the options that change how a dialog behaves are here, the ones that would
 * let one dialog look unlike the rest are not.
 */
export interface TilesmithDialogConfig<D = unknown> {
    /** Reaches the opened component through `inject(TILESMITH_DIALOG_DATA)`. */
    data?: D;
    /** Defaults to `'md'`. Ignored when `width` is set. */
    size?: TilesmithDialogSize;
    /** Any CSS width, for the case no size fits. Still capped to the viewport. */
    width?: string;
    /**
     * Blocks Escape and the backdrop. Reach for it only where a stray click
     * would lose work — a dialog the user cannot dismiss is a trap otherwise.
     */
    disableClose?: boolean;
    /** Added to the built-in panel class, not in place of it. */
    panelClass?: string | string[];
    /**
     * Defaults to `'first-tabbable'`, which lands on the first field rather
     * than on the close button. A CSS selector works too.
     */
    autoFocus?: string;
    /** Returns focus to whatever opened the dialog. Defaults to `true`. */
    restoreFocus?: boolean;
    /**
     * Accessible name for the panel. Only needed when the content has no
     * `ngx-tilesmith-dialog` title for screen readers to read it from.
     */
    ariaLabel?: string;
    /** Id of the element that describes the dialog, read out after its name. */
    ariaDescribedBy?: string;
    /** Where the opened component finds its services, for those provided by a route or a component: `inject(Injector)`. */
    injector?: Injector;
    /** Same, and closes the dialog along with the component that holds this container. */
    viewContainerRef?: ViewContainerRef;
}

/** Applied to the overlay pane of every dialog this service opens. */
export const TILESMITH_DIALOG_PANEL_CLASS = 'ngx-tilesmith-dialog-panel';
