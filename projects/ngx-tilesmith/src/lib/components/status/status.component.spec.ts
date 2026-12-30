import { TestBed } from '@angular/core/testing';
import { TilesmithStatusComponent } from './status.component';

describe('TilesmithStatusComponent', () => {
    it('exposes fill and tone to the styles, and hides the disc from assistive technology', () => {
        const fixture = TestBed.createComponent(TilesmithStatusComponent);
        fixture.componentRef.setInput('fill', 'half');
        fixture.componentRef.setInput('tone', 'danger');
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        expect(host.dataset['fill']).toBe('half');
        expect(host.dataset['tone']).toBe('danger');
        expect(host.querySelector('.status-mark')?.getAttribute('aria-hidden')).toBe('true');
    });

    it('lets a colour replace the tone', () => {
        const fixture = TestBed.createComponent(TilesmithStatusComponent);
        fixture.componentRef.setInput('color', 'rgb(1, 2, 3)');
        fixture.detectChanges();
        expect(getComputedStyle(fixture.nativeElement.querySelector('.status-mark')).backgroundImage).toContain('rgb(1, 2, 3)');
    });
});
