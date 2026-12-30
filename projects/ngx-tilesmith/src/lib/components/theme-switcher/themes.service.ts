import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { TILESMITH_THEMES, TilesmithTheme } from './theme.model';

export const TILESMITH_THEME_STORAGE_KEY = 'ngx-tilesmith-theme';

/** The theme of the application: its variables, set on `<html>`. `ngx-tilesmith-theme-switcher` picks it; so can your own code. */
@Injectable({ providedIn: 'root' })
export class TilesmithThemes {
    private readonly style = inject(DOCUMENT).documentElement.style;
    private readonly theme = signal<TilesmithTheme>(TILESMITH_THEMES[0]);
    private storageKey = TILESMITH_THEME_STORAGE_KEY;
    private started = false;

    readonly current = this.theme.asReadonly();

    /** Replaces the current theme, and remembers its `id` for the next visit. */
    use(theme: TilesmithTheme): void {
        this.apply(theme);
        if (!this.storageKey) return;
        // Storage throws when the browser blocks site data: the theme itself still applies.
        try {
            localStorage.setItem(this.storageKey, theme.id);
        } catch {
            // Not remembered.
        }
    }

    /**
     * Brings back the theme of the last visit, if it is one of `themes`. The switcher calls it; call it yourself when the
     * application starts if the switcher only shows later. Does nothing once a theme was used or restored.
     */
    restore(themes: readonly TilesmithTheme[] = TILESMITH_THEMES, storageKey = TILESMITH_THEME_STORAGE_KEY): void {
        if (this.started) return;
        this.storageKey = storageKey;
        this.started = true;
        try {
            const id = storageKey && localStorage.getItem(storageKey);
            const saved = themes.find((theme) => theme.id === id);
            if (saved) this.apply(saved);
        } catch {
            // Nothing to bring back.
        }
    }

    private apply(theme: TilesmithTheme): void {
        this.started = true;
        for (const name of Object.keys(this.theme().variables)) this.style.removeProperty(name);
        for (const [name, value] of Object.entries(theme.variables)) this.style.setProperty(name, value);
        this.theme.set(theme);
    }
}
