import { CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component, OnInit, inject, input, output } from '@angular/core';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithMenuComponent } from '../menu/menu.component';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';
import { TILESMITH_THEMES, TilesmithTheme } from './theme.model';
import { TILESMITH_THEME_STORAGE_KEY, TilesmithThemes } from './themes.service';

/** The library's own colours, for the tiles of a theme that does not set them. */
const DEFAULTS: Record<string, string> = {
    primary: 'light-dark(#3b2bd6, #a99fff)',
    accent: '#ffc93c',
    bar: 'light-dark(#1d1738, #0e0922)',
};

/**
 * A button that opens the list of themes and applies the picked one to the whole page. Light or dark is
 * another choice, the header's: every theme has both.
 */
@Component({
    selector: 'ngx-tilesmith-theme-switcher',
    imports: [CdkMenuItemRadio, CdkMenuTrigger, TilesmithIconComponent, TilesmithMenuComponent, TilesmithTooltipDirective],
    templateUrl: './theme-switcher.component.html',
    styleUrl: './theme-switcher.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithThemeSwitcherComponent implements OnInit {
    private readonly service = inject(TilesmithThemes);

    readonly themes = input<readonly TilesmithTheme[]>(TILESMITH_THEMES);
    readonly label = input('Theme');
    /** Writes the name of the current theme next to the icon. */
    readonly showName = input(false);
    /** Where the choice is saved in the browser. `''` saves nothing. */
    readonly storageKey = input(TILESMITH_THEME_STORAGE_KEY);

    /** A theme was picked in the list. */
    readonly themeChange = output<TilesmithTheme>();

    protected readonly current = this.service.current;
    protected readonly swatch = ['primary', 'accent', 'bar'];

    ngOnInit(): void {
        this.service.restore(this.themes(), this.storageKey());
    }

    protected pick(theme: TilesmithTheme): void {
        this.service.use(theme);
        this.themeChange.emit(theme);
    }

    protected colour(theme: TilesmithTheme, name: string): string {
        return theme.variables[`--ngx-tilesmith-${name}`] ?? DEFAULTS[name];
    }
}
