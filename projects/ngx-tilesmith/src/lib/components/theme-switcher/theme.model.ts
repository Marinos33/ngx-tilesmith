/** A look for the whole application: CSS variables of the library, each with its light and dark value. */
export interface TilesmithTheme {
    /** What is saved to find the theme again on the next visit. */
    id: string;
    name: string;
    /** `--ngx-tilesmith-*` variables. What is left out keeps the library's own value. */
    variables: Readonly<Record<string, string>>;
}

/** Light and dark value of each colour, in the order of `COLOURS`. */
type Palette = readonly (readonly [string, string])[];

const COLOURS = ['ink', 'muted', 'surface', 'field', 'bar', 'on-bar', 'primary', 'on-primary', 'accent', 'on-accent', 'selected', 'danger', 'on-danger'];

const colours = (palette: Palette): Record<string, string> =>
    Object.fromEntries(palette.map(([light, dark], i) => [`--ngx-tilesmith-${COLOURS[i]}`, light === dark ? light : `light-dark(${light}, ${dark})`]));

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

const SOFT = corners('8px', '12px', '8px', '4px', '8px');
const ROUND = corners('18px', '22px', '999px', '7px', '999px');
const SQUARE = corners('0', '0', '0', '0', '0');

const font = (family: string): Record<string, string> => ({
    '--ngx-tilesmith-font': family,
    '--ngx-tilesmith-font-heading': family,
    '--ngx-tilesmith-font-heading-weight': '700',
});

const SYSTEM = font('system-ui, sans-serif');
const MONO = font('ui-monospace, Consolas, Menlo, monospace');

const WHITE = '#ffffff';

/** Ready-made themes, the library's own look first. Every text colour has a contrast of 4.5 or more on its background. */
export const TILESMITH_THEMES: readonly TilesmithTheme[] = [
    { id: 'tilesmith', name: 'Tilesmith', variables: {} },
    {
        id: 'ocean',
        name: 'Ocean',
        variables: {
            ...colours([
                ['#0b2540', '#e8f4ff'], ['#47617d', '#a9c3da'], [WHITE, '#0f2a40'], ['#e4eff7', '#1b3d57'], ['#0b3556', '#071a2a'], [WHITE, WHITE],
                ['#0a64a4', '#74c0f5'], [WHITE, '#0b2540'], ['#ff9b71', '#ff9b71'], ['#0b2540', '#0b2540'], ['#cfe6f8', '#225678'],
                ['#b92d1c', '#ff9384'], [WHITE, '#0b2540'],
            ]),
            ...SOFT,
            ...SYSTEM,
        },
    },
    {
        id: 'forest',
        name: 'Forest',
        variables: colours([
            ['#16291f', '#eaf5ec'], ['#4c6355', '#aac4b2'], [WHITE, '#183024'], ['#e8f0e6', '#264534'], ['#1d3b2b', '#0d1d15'], [WHITE, WHITE],
            ['#1d6b45', '#82d4a4'], [WHITE, '#16291f'], ['#f2b134', '#f2b134'], ['#16291f', '#16291f'], ['#cfe7d3', '#2f5c44'],
            ['#b5301a', '#ff9a85'], [WHITE, '#16291f'],
        ]),
    },
    {
        id: 'sunset',
        name: 'Sunset',
        variables: {
            ...colours([
                ['#3a1620', '#fff0ea'], ['#7a505a', '#dcb5ae'], ['#fffaf6', '#351822'], ['#fbe9df', '#502733'], ['#5c1d33', '#210c14'], [WHITE, WHITE],
                ['#b3371f', '#ffa183'], [WHITE, '#3a1620'], ['#ffc44d', '#ffc44d'], ['#3a1620', '#3a1620'], ['#ffd9c7', '#6b3340'],
                ['#a3123a', '#ff9db0'], [WHITE, '#3a1620'],
            ]),
            ...ROUND,
        },
    },
    {
        id: 'blossom',
        name: 'Blossom',
        variables: {
            ...colours([
                ['#3a1436', '#fdeefb'], ['#755071', '#d6b3d2'], [WHITE, '#2f1730'], ['#f9e9f5', '#482649'], ['#6b1f5c', '#1d0c1e'], [WHITE, WHITE],
                ['#a32386', '#f29bdc'], [WHITE, '#3a1436'], ['#8fe0c8', '#8fe0c8'], ['#3a1436', '#3a1436'], ['#f6d0ec', '#633163'],
                ['#b8202f', '#ff98a0'], [WHITE, '#3a1436'],
            ]),
            ...ROUND,
        },
    },
    {
        id: 'graphite',
        name: 'Graphite',
        variables: {
            ...colours([
                ['#1f2328', '#eceff2'], ['#59616b', '#b4bcc6'], [WHITE, '#23282e'], ['#eceff2', '#343b43'], ['#24292f', '#14171a'], [WHITE, WHITE],
                ['#3d4657', '#b4c1d6'], [WHITE, '#1f2328'], ['#7be0b5', '#7be0b5'], ['#1f2328', '#1f2328'], ['#d8dee6', '#46505c'],
                ['#b42a1e', '#ff9b8f'], [WHITE, '#1f2328'],
            ]),
            ...SOFT,
            ...SYSTEM,
        },
    },
    {
        id: 'terminal',
        name: 'Terminal',
        variables: {
            ...colours([
                ['#12311c', '#c9f7d2'], ['#45684f', '#8cc79a'], ['#f6fff6', '#0c140e'], ['#e0f2e2', '#18281c'], ['#0c1f12', '#050a06'], ['#a8f5b8', '#a8f5b8'],
                ['#136c2e', '#6df08b'], [WHITE, '#07200f'], ['#ffe066', '#ffe066'], ['#12311c', '#07200f'], ['#c5eacb', '#1f4a2b'],
                ['#a62a1a', '#ff9583'], [WHITE, '#07200f'],
            ]),
            ...SQUARE,
            ...MONO,
        },
    },
    {
        id: 'contrast',
        name: 'High contrast',
        variables: {
            ...colours([
                ['#000000', WHITE], ['#333333', '#dddddd'], [WHITE, '#000000'], ['#ececec', '#2b2b2b'], ['#000000', '#000000'], [WHITE, WHITE],
                ['#0033cc', '#ffe500'], [WHITE, '#000000'], ['#ffe500', '#ffe500'], ['#000000', '#000000'], ['#cfdcff', '#4a4a00'],
                ['#a80000', '#ffa3a3'], [WHITE, '#000000'],
            ]),
            ...SQUARE,
            ...SYSTEM,
        },
    },
];
