import { BreakpointObserver } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TilesmithBreadcrumbItem } from './breadcrumb.model';
import { TilesmithBreadcrumbComponent } from './breadcrumb.component';

describe('TilesmithBreadcrumbComponent', () => {
    let fixture: ComponentFixture<TilesmithBreadcrumbComponent>;

    const render = (items: TilesmithBreadcrumbItem[], inputs: Record<string, unknown> = {}): HTMLElement => {
        fixture.componentRef.setInput('items', items);
        for (const [key, value] of Object.entries(inputs)) {
            fixture.componentRef.setInput(key, value);
        }
        fixture.detectChanges();
        return fixture.nativeElement;
    };
    const entries = (el: HTMLElement) => Array.from(el.querySelectorAll('.ngx-tilesmith-breadcrumb-item'));

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TilesmithBreadcrumbComponent], providers: [provideRouter([])] });
        fixture = TestBed.createComponent(TilesmithBreadcrumbComponent);
    });

    it('renders a link for a routed step, plain text for the active one, and a separator between steps', () => {
        const el = render([
            { label: 'Deliveries', route: '/deliveries' },
            { label: 'Results', active: true },
        ]);

        expect(entries(el).map((e) => e.tagName)).toEqual(['A', 'SPAN']);
        expect(el.querySelector('a')?.getAttribute('href')).toBe('/deliveries');
        expect(el.querySelector('.is-active')?.getAttribute('aria-current')).toBe('page');
        expect(el.querySelectorAll('.ngx-tilesmith-breadcrumb-separator').length).toBe(1);
        expect(el.querySelectorAll('nav > ol > li').length).toBe(2);
    });

    it('renders a button for an action step and runs the action on click', () => {
        const action = jasmine.createSpy('action');
        const el = render([{ label: 'Back', action }, { label: 'Page', active: true }]);

        (el.querySelector('button') as HTMLButtonElement).click();

        expect(action).toHaveBeenCalledTimes(1);
    });

    it('renders a step marked clickable: false as plain text', () => {
        const el = render([{ label: 'Group', route: '/group', clickable: false }, { label: 'Page', active: true }]);

        expect(entries(el).map((e) => e.tagName)).toEqual(['SPAN', 'SPAN']);
    });

    it('freezes every step while disabled', () => {
        const action = jasmine.createSpy('action');
        const el = render(
            [{ label: 'Deliveries', route: '/deliveries' }, { label: 'Back', action }, { label: 'Page', active: true }],
            { disabled: true },
        );

        expect(el.querySelector('a')).toBeNull();
        expect(el.querySelector('button')).toBeNull();
        fixture.componentInstance.onItemClick({ label: 'Back', action });
        expect(action).not.toHaveBeenCalled();
    });

    it('does not run the action of a disabled step', () => {
        const action = jasmine.createSpy('action');

        fixture.componentRef.setInput('items', []);
        fixture.componentInstance.onItemClick({ label: 'Back', action, disabled: true });

        expect(action).not.toHaveBeenCalled();
    });

    it('draws its own border by default and drops it with bordered=false', () => {
        render([{ label: 'Page', active: true }]);
        expect(fixture.nativeElement.classList).toContain('is-bordered');

        render([{ label: 'Page', active: true }], { bordered: false });
        expect(fixture.nativeElement.classList).not.toContain('is-bordered');
    });

    it('names the navigation landmark', () => {
        const el = render([{ label: 'Page', active: true }], { ariaLabel: 'Where you are' });

        expect(el.querySelector('nav')?.getAttribute('aria-label')).toBe('Where you are');
    });
});

describe('TilesmithBreadcrumbComponent duplicate labels', () => {
    it('renders two steps with the same label without a duplicate-key warning', () => {
        TestBed.configureTestingModule({ imports: [TilesmithBreadcrumbComponent], providers: [provideRouter([])] });
        const warn = spyOn(console, 'warn');
        const fixture = TestBed.createComponent(TilesmithBreadcrumbComponent);
        const trail = (current: string) => [{ label: 'Client', route: '/a' }, { label: 'Client', route: '/b' }, { label: current }];
        fixture.componentRef.setInput('items', trail('One'));
        fixture.detectChanges();
        fixture.componentRef.setInput('items', trail('Two'));
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelectorAll('.ngx-tilesmith-breadcrumb-item').length).toBe(3);
        expect(warn).not.toHaveBeenCalled();
    });
});

describe('TilesmithBreadcrumbComponent on mobile', () => {
    function create(count: number, collapseOnMobile = true): HTMLElement {
        TestBed.configureTestingModule({
            providers: [provideRouter([]), { provide: BreakpointObserver, useValue: { observe: () => of({ matches: true, breakpoints: {} }) } }],
        });
        const fixture = TestBed.createComponent(TilesmithBreadcrumbComponent);
        fixture.componentRef.setInput('items', Array.from({ length: count }, (_, i) => ({ label: `Step ${i + 1}`, route: `/${i + 1}` })));
        fixture.componentRef.setInput('collapseOnMobile', collapseOnMobile);
        fixture.detectChanges();
        return fixture.nativeElement;
    }
    const links = (host: HTMLElement) => Array.from(host.querySelectorAll('a')).map((a) => a.textContent?.trim());

    it('folds the middle of a long trail into a named menu, where every step stays reachable', () => {
        const host = create(5);
        expect(links(host)).toEqual(['Step 1', 'Step 5']);
        host.querySelector<HTMLElement>('button[aria-label="Show hidden steps"]')!.click();
        expect(Array.from(document.querySelectorAll('[role=menuitem]')).map((item) => item.textContent?.trim())).toEqual(['Step 2', 'Step 3', 'Step 4']);
    });

    it('leaves a short trail whole, and a long one when asked to', () => {
        expect(links(create(3)).length).toBe(3);
        TestBed.resetTestingModule();
        expect(links(create(5, false)).length).toBe(5);
    });
});
