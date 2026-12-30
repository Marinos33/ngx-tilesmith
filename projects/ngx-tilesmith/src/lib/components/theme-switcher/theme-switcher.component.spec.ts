import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TILESMITH_THEMES, TilesmithTheme } from './theme.model';
import { TilesmithThemeSwitcherComponent } from './theme-switcher.component';
import { TILESMITH_THEME_STORAGE_KEY, TilesmithThemes } from './themes.service';

const PRIMARY = '--ngx-tilesmith-primary';
const root = document.documentElement;

describe('Themes', () => {
    beforeEach(() => localStorage.removeItem(TILESMITH_THEME_STORAGE_KEY));

    afterEach(() => {
        TestBed.inject(TilesmithThemes).use(TILESMITH_THEMES[0]);
        localStorage.removeItem(TILESMITH_THEME_STORAGE_KEY);
    });

    function create(inputs: Record<string, unknown> = {}): ComponentFixture<TilesmithThemeSwitcherComponent> {
        const fixture = TestBed.createComponent(TilesmithThemeSwitcherComponent);
        for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
        fixture.detectChanges();
        return fixture;
    }

    const trigger = (fixture: ComponentFixture<unknown>): HTMLElement => fixture.nativeElement.querySelector('button');
    const items = () => Array.from(document.querySelectorAll<HTMLElement>('[role=menuitemradio]'));

    it('lists the themes, marks the current one and applies the picked one', async () => {
        const fixture = create();
        const picked: string[] = [];
        fixture.componentInstance.themeChange.subscribe((theme) => picked.push(theme.id));
        trigger(fixture).click();
        fixture.detectChanges();

        expect(items().map((item) => item.textContent?.trim())).toEqual(TILESMITH_THEMES.map((theme) => theme.name));
        expect(items().filter((item) => item.getAttribute('aria-checked') === 'true').length).toBe(1);

        items()[1].click();
        await fixture.whenStable();
        fixture.detectChanges();
        expect(picked).toEqual(['ocean']);
        expect(root.style.getPropertyValue(PRIMARY)).toBe(TILESMITH_THEMES[1].variables[PRIMARY]);
        expect(trigger(fixture).getAttribute('aria-label')).toBe('Theme: Ocean');
        expect(items().length).withContext('the list closes').toBe(0);
    });

    it('leaves nothing of the previous theme behind', () => {
        const service = TestBed.inject(TilesmithThemes);
        service.use(TILESMITH_THEMES.find((theme) => theme.id === 'terminal')!);
        service.use({ id: 'brand', name: 'Brand', variables: { [PRIMARY]: '#0b6b57' } });
        expect(Array.from(root.style).filter((name) => name.startsWith('--ngx-tilesmith-'))).toEqual([PRIMARY]);
    });

    it('brings back the theme of the last visit, once', () => {
        localStorage.setItem(TILESMITH_THEME_STORAGE_KEY, 'forest');
        const service = TestBed.inject(TilesmithThemes);
        create();
        expect(service.current().id).toBe('forest');

        const own: TilesmithTheme = { id: 'own', name: 'Own', variables: {} };
        service.use(own);
        create();
        expect(service.current()).toBe(own);
    });

    it('ignores a saved theme that is not in the list, and saves nothing without a key', () => {
        localStorage.setItem(TILESMITH_THEME_STORAGE_KEY, 'gone');
        create({ storageKey: '' });
        const service = TestBed.inject(TilesmithThemes);
        expect(service.current().id).toBe('tilesmith');
        service.use(TILESMITH_THEMES[2]);
        expect(localStorage.getItem(TILESMITH_THEME_STORAGE_KEY)).toBe('gone');
    });
});

describe('TILESMITH_THEMES', () => {
    const channel = (hex: string, at: number): number => {
        const c = parseInt(hex.slice(at, at + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = (hex: string): number => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
    const contrast = (a: string, b: string): number => {
        const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (light + 0.05) / (dark + 0.05);
    };

    /** Text, then what is behind it. */
    const PAIRS = [
        ['ink', 'surface'], ['ink', 'field'], ['ink', 'selected'], ['muted', 'surface'], ['muted', 'field'], ['primary', 'surface'],
        ['on-primary', 'primary'], ['on-accent', 'accent'], ['on-bar', 'bar'], ['danger', 'surface'], ['on-danger', 'danger'],
    ];

    for (const theme of TILESMITH_THEMES.filter((candidate) => PRIMARY in candidate.variables)) {
        it(`${theme.name}: every text is readable, light and dark`, () => {
            const colour = (name: string, dark: number): string => {
                const values = theme.variables[`--ngx-tilesmith-${name}`].match(/#[0-9a-f]{6}/g)!;
                return values[dark] ?? values[0];
            };
            for (const dark of [0, 1]) {
                for (const [text, back] of PAIRS) {
                    const ratio = contrast(colour(text, dark), colour(back, dark));
                    expect(ratio).withContext(`${text} on ${back}, ${dark ? 'dark' : 'light'}: ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(4.5);
                }
            }
        });
    }

    it('has unique ids', () => {
        expect(new Set(TILESMITH_THEMES.map((theme) => theme.id)).size).toBe(TILESMITH_THEMES.length);
    });
});
