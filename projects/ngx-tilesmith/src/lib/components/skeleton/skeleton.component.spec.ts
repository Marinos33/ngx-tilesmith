import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithSkeletonComponent } from './skeleton.component';

describe('TilesmithSkeletonComponent', () => {
    let fixture: ComponentFixture<TilesmithSkeletonComponent>;
    let component: TilesmithSkeletonComponent;

    function bars(): HTMLElement[] {
        return Array.from(fixture.nativeElement.querySelectorAll('.sk-bar'));
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TilesmithSkeletonComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TilesmithSkeletonComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('renders a single bar by default', () => {
        expect(bars().length).toBe(1);
    });

    describe('count', () => {
        it('renders one bar per count', () => {
            fixture.componentRef.setInput('count', 4);
            fixture.detectChanges();
            expect(bars().length).toBe(4);
        });

        it('falls back to a single bar for counts below one', () => {
            fixture.componentRef.setInput('count', 0);
            fixture.detectChanges();
            expect(bars().length).toBe(1);

            fixture.componentRef.setInput('count', -3);
            fixture.detectChanges();
            expect(bars().length).toBe(1);
        });

        it('falls back to a single bar when the count is not a number', () => {
            fixture.componentRef.setInput('count', NaN);
            fixture.detectChanges();
            expect(bars().length).toBe(1);
        });

        it('truncates a fractional count', () => {
            fixture.componentRef.setInput('count', 3.7);
            fixture.detectChanges();
            expect(bars().length).toBe(3);
        });
    });

    describe('last text bar', () => {
        it('shortens the last bar when several text bars are stacked', () => {
            fixture.componentRef.setInput('count', 3);
            fixture.componentRef.setInput('lastLineWidth', '40%');
            fixture.detectChanges();

            const rendered = bars();
            expect(component.shortensLastBar()).toBeTrue();
            expect(rendered[rendered.length - 1].style.width).toBe('40%');
            expect(rendered[0].style.width).toBe('');
        });

        it('leaves a single text bar at full width', () => {
            fixture.componentRef.setInput('lastLineWidth', '40%');
            fixture.detectChanges();

            expect(component.shortensLastBar()).toBeFalse();
            expect(bars()[0].style.width).toBe('');
        });

        it('does not shorten non-text variants', () => {
            fixture.componentRef.setInput('variant', 'rect');
            fixture.componentRef.setInput('count', 2);
            fixture.componentRef.setInput('lastLineWidth', '40%');
            fixture.detectChanges();

            expect(component.shortensLastBar()).toBeFalse();
            expect(bars()[1].style.width).toBe('');
        });

        it('applies an explicit width to every bar', () => {
            fixture.componentRef.setInput('variant', 'rect');
            fixture.componentRef.setInput('count', 2);
            fixture.componentRef.setInput('width', '120px');
            fixture.detectChanges();

            expect(bars().every((bar) => bar.style.width === '120px')).toBeTrue();
        });
    });

    describe('host', () => {
        it('exposes a single loading status rather than one per bar', () => {
            fixture.componentRef.setInput('count', 5);
            fixture.detectChanges();

            const host: HTMLElement = fixture.nativeElement;
            expect(host.getAttribute('role')).toBe('status');
            expect(host.getAttribute('aria-busy')).toBe('true');
            expect(host.getAttribute('aria-label')).toBe('Loading…');
            expect(host.querySelector('.sk-stack')?.getAttribute('aria-hidden')).toBe('true');
        });

        it('uses the given aria label', () => {
            fixture.componentRef.setInput('ariaLabel', 'Loading invoices');
            fixture.detectChanges();
            expect(fixture.nativeElement.getAttribute('aria-label')).toBe('Loading invoices');
        });

        it('reflects variant and animation as classes', () => {
            fixture.componentRef.setInput('variant', 'circle');
            fixture.componentRef.setInput('animation', 'pulse');
            fixture.detectChanges();

            const host: HTMLElement = fixture.nativeElement;
            expect(host.classList).toContain('is-circle');
            expect(host.classList).toContain('anim-pulse');
        });
    });

    it('passes height, gap and radius through as inline styles', () => {
        fixture.componentRef.setInput('height', '22px');
        fixture.componentRef.setInput('gap', '18px');
        fixture.componentRef.setInput('radius', '2px');
        fixture.detectChanges();

        const stack: HTMLElement = fixture.nativeElement.querySelector('.sk-stack');
        expect(stack.style.gap).toBe('18px');
        expect(bars()[0].style.height).toBe('22px');
        expect(bars()[0].style.borderRadius).toBe('2px');
    });
});
