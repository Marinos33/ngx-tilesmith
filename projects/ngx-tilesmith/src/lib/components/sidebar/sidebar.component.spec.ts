import { BreakpointObserver } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { TilesmithMenuItem, bestMenuMatch, findActiveMenuItem, isMenuItemActive, menuLinkMatch } from './menu-item.model';
import { TilesmithSidebarComponent } from './sidebar.component';

describe('TilesmithSidebarComponent additions', () => {
    function create(inputs: Record<string, unknown>) {
        TestBed.configureTestingModule({
            imports: [TilesmithSidebarComponent],
            providers: [provideRouter([])],
        });
        const fixture = TestBed.createComponent(TilesmithSidebarComponent);
        fixture.componentRef.setInput('menuItems', [{ name: 'Alpha', link: '/a' }]);
        fixture.componentRef.setInput('title', 'T');
        for (const [k, v] of Object.entries(inputs)) fixture.componentRef.setInput(k, v);
        fixture.detectChanges();
        return fixture;
    }

    it('renders the title as a link when titleLink is set', () => {
        const el: HTMLElement = create({ titleLink: '/home' }).nativeElement;
        expect(el.querySelector('a.ngx-tilesmith-title-link')?.getAttribute('href')).toBe('/home');
    });

    it('renders a plain title by default', () => {
        expect(create({}).nativeElement.querySelector('a.ngx-tilesmith-title-link')).toBeNull();
    });

    it('searchTerm feeds searchValue without emitting searchChanged', () => {
        const fixture = create({ showSearchIcon: true });
        let emitted = 0;
        fixture.componentInstance.searchChanged.subscribe(() => emitted++);
        fixture.componentRef.setInput('searchTerm', 'foo');
        fixture.detectChanges();
        expect(fixture.componentInstance.searchValue()).toBe('foo');
        expect(emitted).toBe(0);
    });

    it('truncateItemTitle adds a title attribute on entries', () => {
        const el: HTMLElement = create({ truncateItemTitle: true }).nativeElement;
        expect(el.querySelector('.menu-row-label')?.getAttribute('title')).toBe('Alpha');
    });

    describe('defaultExpanded groups', () => {
        const groups = [
            { name: 'Active', defaultExpanded: true, subItems: [{ name: 'One', link: '/one' }] },
            { name: 'Inactive', subItems: [{ name: 'Two', link: '/two' }] },
        ];
        const open = (el: HTMLElement) => Array.from(el.querySelectorAll('[aria-expanded="true"]')).length;

        it('opens a defaultExpanded group present at init', () => {
            const fixture = create({ menuItems: groups });
            expect(open(fixture.nativeElement)).toBe(1);
        });

        it('opens a defaultExpanded group that arrives after init, once', () => {
            const fixture = create({ menuItems: [] });
            expect(open(fixture.nativeElement)).toBe(0);

            fixture.componentRef.setInput('menuItems', groups);
            fixture.detectChanges();
            expect(open(fixture.nativeElement)).toBe(1);

            // the user closes it: a new menu array must not reopen it
            (fixture.nativeElement.querySelector('[aria-expanded="true"]') as HTMLElement).click();
            fixture.detectChanges();
            expect(open(fixture.nativeElement)).toBe(0);

            fixture.componentRef.setInput('menuItems', groups.map((g) => ({ ...g })));
            fixture.detectChanges();
            expect(open(fixture.nativeElement)).toBe(0);
        });

        it('opens the groups that match a search', () => {
            const fixture = create({ menuItems: groups, showSearchIcon: true });
            expect(open(fixture.nativeElement)).toBe(1);

            fixture.componentRef.setInput('searchTerm', 'two');
            fixture.detectChanges();

            const rows = Array.from(fixture.nativeElement.querySelectorAll('.menu-row-label')).map((e) => (e as HTMLElement).textContent?.trim());
            expect(rows).toContain('Inactive');
            expect(rows).toContain('Two');
            expect(rows).not.toContain('One');
            expect(open(fixture.nativeElement)).toBe(1);
        });
    });

    describe('mobile drawer scroll lock', () => {
        let breakpoint: BehaviorSubject<{ matches: boolean }>;

        function createMobile() {
            breakpoint = new BehaviorSubject<{ matches: boolean }>({ matches: true });
            TestBed.configureTestingModule({
                imports: [TilesmithSidebarComponent],
                providers: [
                    provideRouter([]),
                    { provide: BreakpointObserver, useValue: { observe: () => breakpoint } },
                ],
            });
            const fixture = TestBed.createComponent(TilesmithSidebarComponent);
            fixture.componentRef.setInput('menuItems', [{ name: 'Alpha', link: '/a' }]);
            fixture.componentRef.setInput('title', 'T');
            fixture.detectChanges();
            fixture.componentInstance.toggleSidenav();
            fixture.detectChanges();
            return fixture;
        }

        afterEach(() => (document.body.style.overflow = ''));

        it('locks the page scroll while the drawer is open', () => {
            createMobile();

            expect(document.body.style.overflow).toBe('hidden');
        });

        it('releases the page scroll when the backdrop closes the drawer', () => {
            const fixture = createMobile();
            fixture.nativeElement.querySelector('.ngx-tilesmith-backdrop').click();
            fixture.detectChanges();

            expect(fixture.componentInstance.isSidenavOpen()).toBeFalse();
            expect(document.body.style.overflow).toBe('');
        });

        it('moves the focus into the drawer, and back to the toggle on Escape', async () => {
            const fixture = createMobile();
            fixture.componentInstance.toggleSidenav();
            fixture.detectChanges();
            document.body.appendChild(fixture.nativeElement);
            const toggle: HTMLElement = fixture.nativeElement.querySelector('.ngx-tilesmith-mobile-toggle');
            const drawer: HTMLElement = fixture.nativeElement.querySelector('.ngx-tilesmith-drawer');
            drawer.style.transition = 'none';
            toggle.focus();
            toggle.click();
            await fixture.whenStable();
            expect(document.activeElement).toBe(drawer);

            drawer.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            await fixture.whenStable();
            expect(document.activeElement).toBe(toggle);
            expect(getComputedStyle(drawer).visibility).toBe('hidden');
        });

        it('puts back the overflow the page had set on body, rather than blanking it', () => {
            document.body.style.overflow = 'scroll';
            const fixture = createMobile();
            expect(document.body.style.overflow).toBe('hidden');

            fixture.componentInstance.toggleSidenav();
            fixture.detectChanges();

            expect(document.body.style.overflow).toBe('scroll');
        });

        it('releases the page scroll when the viewport grows past the mobile breakpoint', () => {
            const fixture = createMobile();

            breakpoint.next({ matches: false });
            fixture.detectChanges();

            expect(document.body.style.overflow).toBe('');
        });

        it('releases the page scroll when the sidebar is destroyed while the drawer is open', () => {
            const fixture = createMobile();

            fixture.destroy();

            expect(document.body.style.overflow).toBe('');
        });
    });

    describe('group of the active page', () => {
        const menu = [{ name: 'Orders', subItems: [{ name: 'Open', link: '/orders/open' }] }];
        const expanded = (el: HTMLElement) => el.querySelector('.menu-row-group')?.getAttribute('aria-expanded');

        function createAt(path: string, menuItems: unknown[]) {
            TestBed.configureTestingModule({
                imports: [TilesmithSidebarComponent],
                // Any URL resolves, so the tests can navigate.
                providers: [
                    provideRouter([{ path: '**', children: [] }]),
                    provideLocationMocks(),
                ],
            });
            TestBed.inject(Location).go(path);
            const fixture = TestBed.createComponent(TilesmithSidebarComponent);
            fixture.componentRef.setInput('menuItems', menuItems);
            fixture.componentRef.setInput('title', 'T');
            fixture.detectChanges();
            return fixture;
        }

        it('is open when the menu is there at init', () => {
            expect(expanded(createAt('/orders/open', menu).nativeElement)).toBe('true');
        });

        it('is open at the root URL for a group holding the "/" link', () => {
            const fixture = createAt('', [{ name: 'General', subItems: [{ name: 'Home', link: '/' }] }]);

            expect(expanded(fixture.nativeElement)).toBe('true');
        });

        it('is open when the menu arrives after init', () => {
            const fixture = createAt('/orders/open', []);

            fixture.componentRef.setInput('menuItems', menu);
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('true');
        });

        it('is open when the active page arrives later inside a group that was already shown', () => {
            const all = { name: 'All', link: '/reviews' };
            const fixture = createAt('/reviews/123', [{ name: 'Reviews', subItems: [all] }]);
            expect(expanded(fixture.nativeElement)).toBe('false');

            fixture.componentRef.setInput('menuItems', [
                { name: 'Reviews', subItems: [all, { name: 'Review 123', link: '/reviews/123' }] },
            ]);
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('true');
        });

        it('opens when the user navigates to a page inside it, not at some later menu change', async () => {
            const fixture = createAt('/home', menu);
            expect(expanded(fixture.nativeElement)).toBe('false');

            await TestBed.inject(Router).navigateByUrl('/orders/open');
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('true');
        });

        it('opens for a navigation that leaves the browser URL alone, as the highlight does', async () => {
            const fixture = createAt('/home', menu);

            await TestBed.inject(Router).navigateByUrl('/orders/open', { skipLocationChange: true });
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('true');
        });

        it('stays closed on navigation once the user has closed it', async () => {
            const fixture = createAt('/home', menu);
            const group = fixture.nativeElement.querySelector('.menu-row-group') as HTMLElement;
            group.click();
            group.click();

            await TestBed.inject(Router).navigateByUrl('/orders/open');
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('false');
        });

        it('stays closed once the user has closed it, even when the menu array is replaced', () => {
            const fixture = createAt('/orders/open', menu);
            (fixture.nativeElement.querySelector('.menu-row-group') as HTMLElement).click();
            fixture.detectChanges();

            fixture.componentRef.setInput('menuItems', menu.map((group) => ({ ...group })));
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('false');
        });

        it('stays closed when the user went into it and closed it, even when the menu array is replaced', () => {
            const fixture = createAt('/home', menu);
            const group = fixture.nativeElement.querySelector('.menu-row-group') as HTMLElement;
            group.click();
            TestBed.inject(Location).go('/orders/open');
            group.click();
            fixture.detectChanges();

            fixture.componentRef.setInput('menuItems', menu.map((item) => ({ ...item })));
            fixture.detectChanges();

            expect(expanded(fixture.nativeElement)).toBe('false');
        });
    });

    it('runs an action-only item on Enter, since a link without href does not react to it', () => {
        let ran = 0;
        const fixture = create({ menuItems: [{ name: 'Sign out', action: () => ran++ }] });
        const row = fixture.nativeElement.querySelector('a.menu-row') as HTMLElement;

        row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

        expect(ran).toBe(1);
    });

    it('shows the children of a group whose own name matches the search', () => {
        const fixture = create({
            menuItems: [
                {
                    name: 'Orders',
                    subItems: [
                        { name: 'Open', link: '/o' },
                        { name: 'Closed', link: '/c' },
                    ],
                },
            ],
            searchTerm: 'orders',
        });

        const labels = Array.from(fixture.nativeElement.querySelectorAll('.menu-row-label')).map((e) =>
            (e as HTMLElement).textContent?.trim(),
        );
        expect(labels).toEqual(['Orders', 'Open', 'Closed']);
    });

    it('closes the search when the rail collapses, so no filter stays active without its field', () => {
        const sidebar = create({ showSearchIcon: true, collapsible: true }).componentInstance;
        const toggled: boolean[] = [];
        sidebar.searchToggled.subscribe((visible) => toggled.push(visible));
        sidebar.toggleSearch();
        sidebar.onSearchChange('alp');

        sidebar.toggleCollapsed();

        expect(sidebar.searchValue()).toBe('');
        expect(toggled).toEqual([true, false]);
    });

    describe('menuLinkMatch', () => {
        it('ignores the fragment of the current URL', () => {
            expect(menuLinkMatch('/orders#top', { link: '/orders' }) >= 0).toBeTrue();
            expect(menuLinkMatch('/orders?state=open#top', { link: '/orders', queryParams: { state: 'open' } }) >= 0).toBeTrue();
        });
    });
});

describe('TilesmithSidebarComponent group markup', () => {
    function create(inputs: Record<string, unknown>): HTMLElement {
        // Desktop: in a narrow window the drawer is closed, so everything in it is hidden anyway.
        const desktop = { observe: () => new BehaviorSubject({ matches: false, breakpoints: {} }) };
        TestBed.configureTestingModule({
            imports: [TilesmithSidebarComponent],
            providers: [provideRouter([]), { provide: BreakpointObserver, useValue: desktop }],
        });
        const fixture = TestBed.createComponent(TilesmithSidebarComponent);
        for (const [k, v] of Object.entries({ title: 'T', ...inputs })) fixture.componentRef.setInput(k, v);
        fixture.detectChanges();
        return fixture.nativeElement;
    }
    const group = { name: 'Reports', subItems: [{ name: 'Child', link: '/c' }] };

    it('points aria-controls at a real element when the group name has spaces', () => {
        const id = create({ menuItems: [group] }).querySelector('.menu-row-group')?.getAttribute('aria-controls') ?? '';
        expect(id).not.toMatch(/\s/);
        expect(document.getElementById(id)).not.toBeNull();
    });

    it('keeps the links of a closed group out of the tab order', () => {
        const el = create({ menuItems: [group] });
        const inner = el.querySelector('.menu-collapse-inner') as HTMLElement;
        inner.style.transition = 'none';
        expect(getComputedStyle(inner).visibility).toBe('hidden');
    });
});

describe('TilesmithSidebarComponent mobile button and labels', () => {
    function create(inputs: Record<string, unknown>): HTMLElement {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: true, breakpoints: {} }) } },
            ],
        });
        const fixture = TestBed.createComponent(TilesmithSidebarComponent);
        for (const [key, value] of Object.entries({ menuItems: [], title: 'T', ...inputs })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture.nativeElement;
    }

    it('translates its button names', () => {
        const names = Array.from(create({ showSearchIcon: true, labels: { openMenu: 'Ouvrir', showSearch: 'Chercher' } }).querySelectorAll('button')).map((b) => b.getAttribute('aria-label'));
        expect(names).toContain('Ouvrir');
        expect(names).toContain('Chercher');
    });

    it('leaves the floating button out when a header opens the menu', () => {
        expect(create({ showMobileToggle: false }).querySelector('.ngx-tilesmith-mobile-toggle')).toBeNull();
    });
});

describe('TilesmithSidebarComponent matching and groups', () => {
    const menu = (...items: TilesmithMenuItem[]) => items;
    const active = (items: TilesmithMenuItem[], url: string) => findActiveMenuItem(items, url, bestMenuMatch(items, url))?.name;

    it('ignores the query parameters an entry does not declare, unless another entry does', () => {
        const items = menu({ name: 'All', link: '/orders' }, { name: 'Open', link: '/orders', queryParams: { state: 'open' } });
        expect(active(items, '/orders?page=2')).toBe('All');
        expect(active(items, '/orders?state=open&page=2')).toBe('Open');
        expect(isMenuItemActive(items[0], '/orders?state=open', bestMenuMatch(items, '/orders?state=open'))).toBeFalse();
    });

    it('matches encoded addresses, and sub-pages only when asked to', () => {
        expect(active(menu({ name: 'Café', link: '/café' }), '/caf%C3%A9')).toBe('Café');
        expect(active(menu({ name: 'Users', link: '/users' }), '/users/12')).toBeUndefined();
        const items = menu({ name: 'Users', link: '/users', matchSubPages: true }, { name: 'New', link: '/users/new' });
        expect(active(items, '/users/12')).toBe('Users');
        expect(active(items, '/users/new')).toBe('New');
        expect(active(items, '/users-old')).toBeUndefined();
    });

    function create(inputs: Record<string, unknown>) {
        TestBed.configureTestingModule({
            providers: [
                provideRouter([{ path: '**', children: [] }]),
                provideLocationMocks(),
                { provide: BreakpointObserver, useValue: { observe: () => new BehaviorSubject({ matches: false, breakpoints: {} }) } },
            ],
        });
        const fixture = TestBed.createComponent(TilesmithSidebarComponent);
        for (const [key, value] of Object.entries({ title: 'T', ...inputs })) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    it('tells two groups of the same name apart', () => {
        const settings = (link: string) => ({ name: 'Settings', subItems: [{ name: 'General', link }] });
        const fixture = create({ menuItems: [{ name: 'A', subItems: [settings('/a')] }, { name: 'B', subItems: [settings('/b')] }] });
        const el: HTMLElement = fixture.nativeElement;
        const ids = Array.from(el.querySelectorAll('.menu-collapse')).map((panel) => panel.id);
        expect(new Set(ids).size).toBe(ids.length);

        const groups = Array.from(el.querySelectorAll<HTMLElement>('button.menu-row-group')).filter((row) => row.textContent?.includes('Settings'));
        groups[0].click();
        fixture.detectChanges();
        expect(groups.map((group) => group.getAttribute('aria-expanded'))).toEqual(['true', 'false']);
    });

    it('closes over the page once an entry was picked, on a wide screen too', () => {
        const fixture = create({ mode: 'over', menuItems: [{ name: 'Alpha', link: '/a' }] });
        fixture.componentInstance.isSidenavOpen.set(true);
        fixture.detectChanges();
        fixture.nativeElement.querySelector('a.menu-row').click();
        expect(fixture.componentInstance.isSidenavOpen()).toBeFalse();
    });

    it('presses an entry without a link with Space', () => {
        const action = jasmine.createSpy('action');
        const row: HTMLElement = create({ menuItems: [{ name: 'Export', action }] }).nativeElement.querySelector('a.menu-row');
        row.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
        expect(action).toHaveBeenCalledTimes(1);
        expect(row.getAttribute('role')).toBe('button');
    });
});
