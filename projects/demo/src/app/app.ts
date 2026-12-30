import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import {
  TilesmithHeaderConfig,
  TilesmithHeaderComponent,
  TilesmithMenuItem,
  TilesmithSidebarComponent,
  TilesmithThemeSwitcherComponent,
} from 'ngx-tilesmith';
import { filter } from 'rxjs';

import { DEMO_GROUPS } from './demo-pages';
import { TILESMITH_VERSION_LABEL } from './version';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    TilesmithHeaderComponent,
    TilesmithSidebarComponent,
    TilesmithThemeSwitcherComponent,
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.scss'],
})
export class App {
  /** Footer of the sidebar. A constant, so no signal to read it through. */
  protected readonly version = TILESMITH_VERSION_LABEL;

  private readonly sidebar = viewChild.required(TilesmithSidebarComponent);
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  // Track sidebar open state
  readonly sidebarOpened = signal(false);

  protected readonly sidebarMenuItems: TilesmithMenuItem[] = [
    { name: 'Home', icon: 'home', link: '/' },
    ...DEMO_GROUPS.map((group) => ({
      name: group.name,
      icon: group.icon,
      defaultExpanded: true,
      subItems: group.pages.map((page) => ({ name: page.name, link: `/components/${page.path}` })),
    })),
  ];

  // Header configuration
  protected readonly headerConfig: TilesmithHeaderConfig = {
    logoSrc: 'logo.svg',
    logoAlt: 'Tilesmith, home page',
    logoHeight: 30,
    logoWidth: 30,
    title: 'Tilesmith',
    showHomeButton: false,
    showSettingsButton: false,
    showLanguageSelector: false,
    homeRoute: '/',
    showThemeToggle: true,
    showPattern: true,
  };

  constructor() {
    // Watch sidebar state changes
    effect(() => this.sidebarOpened.set(this.sidebar().isSidenavOpen()));

    // The sidebar's content area scrolls, not the window, so the router can't reset it by itself.
    inject(Router)
      .events.pipe(
        // An address with a fragment scrolls by itself.
        filter((event) => event instanceof NavigationEnd && !event.urlAfterRedirects.includes('#')),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.content().nativeElement.parentElement?.scrollTo({ top: 0, behavior: 'instant' }));
  }

  toggleSidebar(): void {
    this.sidebar().toggleSidenav();
  }

  /** Not a plain `#content` link: with `<base href="/">` that would leave the page for the home page. */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.content().nativeElement.focus();
  }
}
