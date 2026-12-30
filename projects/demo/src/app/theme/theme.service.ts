import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { TILESMITH_THEMES, TilesmithTheme, TilesmithThemes } from 'ngx-tilesmith';
import { SURFACES, colorVariables } from './theme-colors';

export type CornerStyle = 'tile' | 'soft' | 'round' | 'square';
export type FontStyle = 'tilesmith' | 'system' | 'serif' | 'mono';

export interface ThemeChoice {
  primary: string;
  accent: string;
  corners: CornerStyle;
  font: FontStyle;
}

export const DEFAULT_THEME: ThemeChoice = { primary: '#3b2bd6', accent: '#ffc93c', corners: 'tile', font: 'tilesmith' };

const corners = (field: string, panel: string, button: string, mark: string, shape: string): Record<string, string> => ({
  '--ngx-tilesmith-radius-field': field,
  '--ngx-tilesmith-radius-field-hover': field,
  '--ngx-tilesmith-radius-panel': panel,
  '--ngx-tilesmith-radius-button': button,
  '--ngx-tilesmith-radius-button-hover': button,
  '--ngx-tilesmith-radius-mark': mark,
  '--ngx-tilesmith-radius-badge': mark,
  '--ngx-tilesmith-radius-switch': shape,
  // Round for all of them: a square one would pass for a checkbox.
  '--ngx-tilesmith-radius-radio': '50%',
  '--ngx-tilesmith-tabs-radius': `${field} ${field} 0 0`,
});

const CORNER_VARIABLES: Record<CornerStyle, Record<string, string>> = {
  tile: {},
  soft: corners('8px', '12px', '8px', '4px', '8px'),
  round: corners('18px', '22px', '999px', '7px', '999px'),
  square: corners('0', '0', '0', '0', '0'),
};

const font = (body: string, heading: string, weight: string): Record<string, string> => ({
  '--ngx-tilesmith-font': body,
  '--ngx-tilesmith-font-heading': heading,
  '--ngx-tilesmith-font-heading-weight': weight,
});

const FONT_VARIABLES: Record<FontStyle, Record<string, string>> = {
  tilesmith: {},
  system: font('system-ui, sans-serif', 'system-ui, sans-serif', '700'),
  serif: font("Charter, 'Iowan Old Style', Georgia, serif", "Charter, 'Iowan Old Style', Georgia, serif", '700'),
  mono: font('ui-monospace, Consolas, Menlo, monospace', 'ui-monospace, Consolas, Menlo, monospace', '700'),
};

/** Light and dark value of a colour of the theme, or `fallback` when the theme leaves it out. */
function pair(theme: TilesmithTheme, name: string, fallback: readonly [string, string]): readonly [string, string] {
  const value = theme.variables[`--ngx-tilesmith-${name}`];
  if (!value) return fallback;
  const [light, dark = light] = value.match(/#[0-9a-f]{6}/gi) ?? fallback;
  return [light, dark];
}

/** The option whose variables the theme uses. The ready-made themes and the editor share the same values. */
function optionOf<K extends string>(theme: TilesmithTheme, options: Record<K, Record<string, string>>, name: string, own: K): K {
  const value = theme.variables[name];
  return (Object.keys(options) as K[]).find((key) => value !== undefined && options[key][name] === value) ?? own;
}

/** What the editor shows for a theme. */
function choiceOf(theme: TilesmithTheme): ThemeChoice {
  return {
    primary: pair(theme, 'primary', [DEFAULT_THEME.primary, ''])[0],
    accent: pair(theme, 'accent', [DEFAULT_THEME.accent, ''])[0],
    corners: optionOf(theme, CORNER_VARIABLES, '--ngx-tilesmith-radius-field', 'tile'),
    font: optionOf(theme, FONT_VARIABLES, '--ngx-tilesmith-font', 'tilesmith'),
  };
}

const EDITED = 'edited';

/**
 * The look picked in the theme editor: the theme of the header's switcher with some values changed. It becomes a
 * theme of its own, unknown to the switcher, so a reload brings the default look back.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly themes = inject(TilesmithThemes);

  /** The last theme picked in the switcher: what the editor starts from. */
  private readonly base = linkedSignal<TilesmithTheme, TilesmithTheme>({
    source: this.themes.current,
    computation: (theme, previous) => (theme.id === EDITED ? (previous?.value ?? TILESMITH_THEMES[0]) : theme),
  });

  readonly choice = linkedSignal<TilesmithTheme, ThemeChoice>({
    source: this.base,
    computation: (theme) => choiceOf(theme),
  });

  /** Only what differs from the library's own look: that is all an application has to copy. */
  readonly css = computed(() => {
    const lines = Object.entries(this.themes.current().variables).map(([name, value]) => `  ${name}: ${value};`);
    return lines.length ? `:root {\n${lines.join('\n')}\n}` : '/* This is the default look: nothing to set. */';
  });

  update(change: Partial<ThemeChoice>): void {
    const base = this.base();
    const choice = { ...this.choice(), ...change };
    this.themes.use({ id: EDITED, name: 'Edited', variables: this.variables(base, choice) });
    this.choice.set(choice);
  }

  reset(): void {
    this.themes.use(TILESMITH_THEMES[0]);
    this.choice.set(DEFAULT_THEME);
  }

  private variables(base: TilesmithTheme, choice: ThemeChoice): Record<string, string> {
    const { primary, accent, corners: corner, font: family } = choice;
    const before = choiceOf(base);
    const recolored = primary !== before.primary || accent !== before.accent;
    const replaced = new Set([
      ...(corner === before.corners ? [] : Object.keys(CORNER_VARIABLES.soft)),
      ...(family === before.font ? [] : Object.keys(FONT_VARIABLES.system)),
    ]);
    return {
      ...Object.fromEntries(Object.entries(base.variables).filter(([name]) => !replaced.has(name))),
      ...(recolored ? colorVariables(primary, accent, pair(base, 'surface', SURFACES)) : {}),
      ...(corner === before.corners ? {} : CORNER_VARIABLES[corner]),
      ...(family === before.font ? {} : FONT_VARIABLES[family]),
    };
  }
}
