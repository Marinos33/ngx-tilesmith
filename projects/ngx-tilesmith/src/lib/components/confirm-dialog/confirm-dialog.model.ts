export interface TilesmithConfirmConfig {
    /** The question, as a short statement. */
    title: string;
    /** What happens if they go ahead — consequences, scope, whether it can be undone. */
    message?: string;
    /** Defaults to `'Confirm'`, or `'Delete'` when `danger` is set. */
    confirmLabel?: string;
    cancelLabel?: string;
    /**
     * Marks the action destructive: error colours, a warning icon, and focus
     * starts on Cancel so Enter can't confirm something irreversible by reflex.
     */
    danger?: boolean;
    /** Overrides the icon. Pass `''` for none. */
    icon?: string;
}

export const DEFAULT_CONFIRM_CONFIG = {
    confirmLabel: 'Confirm',
    dangerConfirmLabel: 'Delete',
    cancelLabel: 'Cancel',
    icon: 'help',
    dangerIcon: 'warning',
} as const;
