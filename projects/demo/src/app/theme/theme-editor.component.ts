import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  TilesmithButtonComponent,
  TilesmithIconComponent,
  TilesmithRadioGroupComponent,
  TilesmithRadioOption,
  TilesmithToast,
} from 'ngx-tilesmith';
import { CornerStyle, DEFAULT_THEME, FontStyle, ThemeService } from './theme.service';

interface Palette {
  name: string;
  primary: string;
  accent: string;
}

/** Colours, corners and font of the whole demo, with the CSS that gives an application the same look. */
@Component({
  selector: 'app-theme-editor',
  imports: [TilesmithButtonComponent, TilesmithIconComponent, TilesmithRadioGroupComponent],
  templateUrl: './theme-editor.component.html',
  styleUrl: './theme-editor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeEditorComponent {
  private readonly clipboard = inject(Clipboard);
  private readonly toast = inject(TilesmithToast);
  protected readonly theme = inject(ThemeService);

  protected readonly palettes: Palette[] = [
    { name: 'Tilesmith', primary: DEFAULT_THEME.primary, accent: DEFAULT_THEME.accent },
    { name: 'Glazed green', primary: '#0b6b57', accent: '#f2b134' },
    { name: 'Terracotta', primary: '#b3401f', accent: '#8fd0ff' },
    { name: 'Delft', primary: '#0d5c9e', accent: '#ff9b71' },
    { name: 'Plum', primary: '#8a1f6b', accent: '#ffd166' },
    { name: 'Slate', primary: '#3d4657', accent: '#7be0b5' },
  ];

  protected readonly corners: TilesmithRadioOption<CornerStyle>[] = [
    { value: 'tile', label: 'Tile' },
    { value: 'soft', label: 'Soft' },
    { value: 'round', label: 'Round' },
    { value: 'square', label: 'Square' },
  ];

  protected readonly fonts: TilesmithRadioOption<FontStyle>[] = [
    { value: 'tilesmith', label: 'Tilesmith' },
    { value: 'system', label: 'System' },
    { value: 'serif', label: 'Serif' },
    { value: 'mono', label: 'Monospace' },
  ];

  protected isPicked({ primary, accent }: Palette): boolean {
    const choice = this.theme.choice();
    return choice.primary === primary && choice.accent === accent;
  }

  protected copy(): void {
    if (this.clipboard.copy(this.theme.css())) {
      this.toast.success('CSS copied');
    } else {
      this.toast.error('The browser refused the copy. Select the text instead.');
    }
  }
}
