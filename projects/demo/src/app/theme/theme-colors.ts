/** Colour maths of the theme editor: keeps text readable whatever colour is picked. */

type Rgb = [number, number, number];

const WHITE = '#ffffff';
/** Text on a light colour, from tilesmith-theme.css. */
const INK = '#1d1738';

/** Panels of the library's own look, light then dark. */
export const SURFACES: readonly [string, string] = [WHITE, '#1f1840'];

/** The least contrast WCAG 2 accepts between a text and what is behind it. */
const READABLE = 4.5;

function parse(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(from: string, to: string, part: number): string {
  const [a, b] = [parse(from), parse(to)];
  return '#' + a.map((channel, i) => Math.round(channel + (b[i] - channel) * part).toString(16).padStart(2, '0')).join('');
}

function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `color`, moved towards `towards` by just enough to be read on `background`. */
function readableOn(background: string, color: string, towards: string): string {
  for (let part = 0; part < 1; part += 0.04) {
    const candidate = mix(color, towards, part);
    if (contrast(candidate, background) >= READABLE) return candidate;
  }
  return towards;
}

/** The variables that follow from a primary and an accent colour, light and dark values together, on the panels of a theme. */
export function colorVariables(primary: string, accent: string, [lightSurface, darkSurface] = SURFACES): Record<string, string> {
  const light = readableOn(lightSurface, primary, INK);
  const dark = readableOn(darkSurface, primary, WHITE);
  return {
    '--ngx-tilesmith-primary': `light-dark(${light}, ${dark})`,
    '--ngx-tilesmith-on-primary': `light-dark(${WHITE}, ${INK})`,
    '--ngx-tilesmith-selected': `light-dark(${mix(light, lightSurface, 0.84)}, ${mix(dark, darkSurface, 0.72)})`,
    '--ngx-tilesmith-accent': accent,
    '--ngx-tilesmith-on-accent': contrast(accent, INK) >= contrast(accent, WHITE) ? INK : WHITE,
  };
}
