import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TilesmithHeaderConfig, TilesmithHeaderComponent } from './header.component';

describe('TilesmithHeaderComponent', () => {
    let fixture: ComponentFixture<TilesmithHeaderComponent>;
    let component: TilesmithHeaderComponent;

    function logoutButton(): HTMLButtonElement | null {
        return fixture.nativeElement.querySelector('.logout-btn');
    }

    function setConfig(config: TilesmithHeaderConfig): void {
        fixture.componentRef.setInput('config', config);
        fixture.detectChanges();
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TilesmithHeaderComponent],
            providers: [
                provideRouter([]),
                // The test browser is narrower than the mobile breakpoint.
                { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false, breakpoints: {} }) } },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(TilesmithHeaderComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('persistPreferences', false);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('logout button', () => {
        it('is absent by default', () => {
            expect(logoutButton()).toBeNull();
        });

        it('appears when showLogoutButton is set', () => {
            setConfig({ showLogoutButton: true });

            expect(logoutButton()).not.toBeNull();
        });

        it('emits logout once per click, without signing anyone out itself', () => {
            setConfig({ showLogoutButton: true });
            let emissions = 0;
            component.logout.subscribe(() => emissions++);

            logoutButton()!.click();

            expect(emissions).toBe(1);
        });

        it('sits after the other actions but before the language switch', () => {
            setConfig({
                showLogoutButton: true,
                showHomeButton: true,
                showSettingsButton: true,
                showThemeToggle: true,
                showLanguageSelector: true,
            });
            const icons = Array.from(
                fixture.nativeElement.querySelectorAll('.navigation-icons .icon-btn')
            ) as HTMLElement[];
            const logoutIndex = icons.findIndex(icon => icon.classList.contains('logout-btn'));
            const languageIndex = icons.findIndex(icon =>
                icon.classList.contains('language-toggle')
            );

            expect(logoutIndex).toBe(icons.length - 2);
            expect(languageIndex).toBe(icons.length - 1);
        });

        it('names itself from the logout tooltip, so it localizes with the rest', () => {
            setConfig({ showLogoutButton: true });
            expect(component.mergedTooltips().logout).toBe('Logout');
            expect(logoutButton()!.getAttribute('aria-label')).toBe('Logout');

            fixture.componentRef.setInput('tooltips', { logout: 'Se deconnecter' });
            fixture.detectChanges();

            expect(component.mergedTooltips().logout).toBe('Se deconnecter');
            expect(logoutButton()!.getAttribute('aria-label')).toBe('Se deconnecter');
        });
    });

    it('names every icon button from its tooltip, so the accessible names localize too', () => {
        setConfig({ showQuickNav: true });
        fixture.componentRef.setInput('quickNavItems', [{ icon: 'star', label: 'Favourites', route: '/fav' }]);
        fixture.componentRef.setInput('tooltips', {
            toggleSidebar: 'Basculer le menu',
            quickNav: 'Navigation rapide',
            home: 'Accueil',
            settings: 'Parametres',
            language: 'Changer de langue',
            switchToDark: 'Mode sombre',
            switchToLight: 'Mode clair',
        });
        fixture.detectChanges();

        const names = Array.from(fixture.nativeElement.querySelectorAll('header :is(button, a.icon-btn)')).map((button) =>
            (button as HTMLElement).getAttribute('aria-label'),
        );

        expect(names).toEqual([
            'Basculer le menu',
            'Navigation rapide',
            'Accueil',
            component.themeTooltip(),
            'Parametres',
            'EN, Changer de langue',
        ]);
    });

    describe('unavailable storage', () => {
        // A browser that blocks site data throws on any localStorage access.
        function createWithBrokenStorage(): TilesmithHeaderComponent {
            spyOn(Storage.prototype, 'getItem').and.throwError('SecurityError');
            spyOn(Storage.prototype, 'setItem').and.throwError('SecurityError');
            const broken = TestBed.createComponent(TilesmithHeaderComponent);
            broken.detectChanges();
            return broken.componentInstance;
        }

        afterEach(() => document.documentElement.classList.remove('dark-theme'));

        it('still renders when reading the saved preferences throws', () => {
            expect(() => createWithBrokenStorage()).not.toThrow();
        });

        it('still switches theme and reports it when saving the preference throws', () => {
            const header = createWithBrokenStorage();
            const changes: boolean[] = [];
            header.themeChange.subscribe((change) => changes.push(change.isDark));
            const wasDark = header.isDarkTheme();

            expect(() => header.toggleTheme()).not.toThrow();

            expect(changes).toEqual([!wasDark]);
        });

        it('still switches language and reports it when saving the preference throws', () => {
            const header = createWithBrokenStorage();
            const codes: string[] = [];
            header.languageChange.subscribe((change) => codes.push(change.language.code));

            expect(() => header.changeLanguage('fr')).not.toThrow();

            expect(codes).toEqual(['fr']);
        });
    });
});

describe('TilesmithHeaderComponent menus and landmarks', () => {
    function create(inputs: Record<string, unknown>, mobile = false): ComponentFixture<TilesmithHeaderComponent> {
        TestBed.configureTestingModule({
            imports: [TilesmithHeaderComponent],
            providers: [
                provideRouter([]),
                { provide: BreakpointObserver, useValue: { observe: () => of({ matches: mobile, breakpoints: {} }) } },
            ],
        });
        const fixture = TestBed.createComponent(TilesmithHeaderComponent);
        fixture.componentRef.setInput('persistPreferences', false);
        for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    function openQuickNav(fixture: ComponentFixture<TilesmithHeaderComponent>): HTMLElement[] {
        fixture.nativeElement.querySelector('[aria-label="Quick Navigation"]').click();
        fixture.detectChanges();
        return Array.from(document.querySelectorAll<HTMLElement>('.ngx-tilesmith-quick-nav-menu .horizontal-item'));
    }

    const quickNavItems = [{ icon: 'a', label: 'Quick', route: '/quick' }, { icon: 'b', label: 'Site', route: 'https://example.org' }];
    const navItems = [{ icon: 'c', label: 'Nav', route: '/nav' }];

    it('is not announced as a heading wrapping every control', () => {
        expect(create({}).nativeElement.querySelector('header').getAttribute('role')).not.toBe('heading');
    });

    it('exposes the quick-nav entries as menu items, so the arrow keys reach them', () => {
        const items = openQuickNav(create({ quickNavItems, config: { showQuickNav: true } }));
        expect(items.map((i) => i.getAttribute('role'))).toEqual(['menuitem', 'menuitem']);
    });

    it('links an external quick-nav entry to its own URL', () => {
        const items = openQuickNav(create({ quickNavItems, config: { showQuickNav: true } }));
        expect(items[1].getAttribute('href')).toBe('https://example.org');
    });

    it('keeps quick-nav entries out of the mobile menu when showQuickNav is off', () => {
        const items = openQuickNav(create({ quickNavItems, navItems, config: { showQuickNav: false } }, true));
        expect(items.map((i) => i.querySelector('.horizontal-label')?.textContent)).toEqual(['Home', 'Nav', 'Settings']);
    });

    it('moves home and settings into the mobile menu, only when they are shown', () => {
        const fixture = create({ navItems, config: { showHomeButton: false, showSettingsButton: false } }, true);
        expect(openQuickNav(fixture).map((i) => i.querySelector('.horizontal-label')?.textContent)).toEqual(['Nav']);
    });

    it('shows the band of tiles when asked to, and never on mobile', () => {
        const band = (mobile: boolean) => create({ config: { showPattern: true } }, mobile).nativeElement.querySelector('ngx-tilesmith-pattern');
        expect(band(false)).not.toBeNull();
        TestBed.resetTestingModule();
        expect(band(true)).toBeNull();
    });

    it('applies the initial language once a late language list arrives', () => {
        const fixture = create({ languages: [], initialLanguageCode: 'nl' });
        fixture.componentRef.setInput('languages', [{ code: 'fr', name: 'Français' }, { code: 'nl', name: 'Nederlands' }]);
        fixture.detectChanges();
        expect(fixture.componentInstance.currentLanguage().code).toBe('nl');
    });
});

describe('TilesmithHeaderComponent links', () => {
    it('renders Home, the navigation items and Settings as links, and says whether the sidebar is open', () => {
        TestBed.configureTestingModule({
            imports: [TilesmithHeaderComponent],
            providers: [
                provideRouter([]),
                { provide: BreakpointObserver, useValue: { observe: () => of({ matches: false, breakpoints: {} }) } },
            ],
        });
        const fixture = TestBed.createComponent(TilesmithHeaderComponent);
        fixture.componentRef.setInput('navItems', [{ icon: 'star', label: 'Favourites', route: '/fav' }]);
        fixture.detectChanges();
        const el: HTMLElement = fixture.nativeElement;

        const links = Array.from(el.querySelectorAll('a.icon-btn')).map((link) => link.getAttribute('href'));
        expect(links).toContain('/fav');
        expect(links.length).toBe(3);
        expect(el.querySelector('button[routerLink], button[ng-reflect-router-link]')).toBeNull();
        expect(el.querySelector('.toggle-btn')?.getAttribute('aria-expanded')).toMatch(/true|false/);
    });
});

describe('TilesmithHeaderComponent restored language', () => {
    const KEY = 'ngx-tilesmith-test-language';
    afterEach(() => localStorage.removeItem(KEY));

    async function restored(initialLanguageCode: string): Promise<string[]> {
        localStorage.setItem(KEY, 'fr');
        TestBed.configureTestingModule({ providers: [provideRouter([])] });
        const fixture = TestBed.createComponent(TilesmithHeaderComponent);
        const codes: string[] = [];
        fixture.componentInstance.languageChange.subscribe(({ language }) => codes.push(language.code));
        fixture.componentRef.setInput('languageStorageKey', KEY);
        fixture.componentRef.setInput('initialLanguageCode', initialLanguageCode);
        fixture.detectChanges();
        await fixture.whenStable();
        return codes;
    }

    it('is reported once when it replaces the one asked for', async () => expect(await restored('en')).toEqual(['fr']));

    it('is not when it is the one asked for', async () => expect(await restored('fr')).toEqual([]));
});
