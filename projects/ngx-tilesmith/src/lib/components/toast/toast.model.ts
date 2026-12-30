import { InjectionToken } from '@angular/core';

export type TilesmithToastType = 'success' | 'error' | 'warning' | 'info';

export type TilesmithToastPosition =
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right';

/** A single button inside a toast — an undo, a retry, a "view details". */
export interface TilesmithToastAction {
    label: string;
    run: () => void;
    /** Leaves the toast open after the action runs. Off by default: the action is usually the end of it. */
    keepOpen?: boolean;
}

export interface TilesmithToastConfig {
    message: string;
    /** Optional bold line above the message. */
    title?: string;
    type?: TilesmithToastType;
    /** Milliseconds before it closes itself. `0` keeps it up until dismissed. */
    duration?: number;
    action?: TilesmithToastAction;
    /** Shows the close button. */
    dismissible?: boolean;
    /** Overrides the icon the type would pick. */
    icon?: string;
}

/** Application-wide defaults, set through `provideTilesmithToasts()`. */
export interface TilesmithToastDefaults {
    position?: TilesmithToastPosition;
    /** Most toasts on screen at once; the oldest is dropped past this. */
    max?: number;
    /** Per-type auto-close delay in ms. `0` means the type never closes itself. */
    durations?: Partial<Record<TilesmithToastType, number>>;
    dismissible?: boolean;
    labels?: TilesmithToastLabels;
}

export interface TilesmithToastLabels {
    /** Accessible name of the close button. */
    dismiss?: string;
    /** Accessible name of the area that holds the toasts. */
    region?: string;
}

export const DEFAULT_TOAST_LABELS: Required<TilesmithToastLabels> = {
    dismiss: 'Dismiss notification',
    region: 'Notifications',
};

export const TILESMITH_TOAST_DEFAULTS = new InjectionToken<TilesmithToastDefaults>('TILESMITH_TOAST_DEFAULTS');

export const DEFAULT_TOAST_DEFAULTS: Required<TilesmithToastDefaults> = {
    position: 'bottom-right',
    max: 5,
    durations: {
        success: 4000,
        info: 5000,
        warning: 7000,
        // Errors do not close themselves. Something went wrong and the person
        // may need to read it, copy it, or act on it — a timer that steals it
        // mid-read is worse than one more click.
        error: 0,
    },
    dismissible: true,
    labels: DEFAULT_TOAST_LABELS,
};

export const DEFAULT_TOAST_ICONS: Record<TilesmithToastType, string> = {
    success: 'check',
    error: 'error',
    warning: 'warning',
    info: 'info',
};

/** Handle on a toast that is on screen. */
export interface TilesmithToastRef {
    readonly id: number;
    /** Closes it now, playing the exit transition. */
    dismiss(): void;
    /** Resolves once it has left the screen. */
    readonly afterDismissed: Promise<void>;
}
