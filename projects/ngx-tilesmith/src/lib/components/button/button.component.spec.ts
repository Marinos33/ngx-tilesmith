import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TilesmithButtonComponent } from './button.component';

@Component({
    imports: [TilesmithButtonComponent],
    template: `
        <form (submit)="submits = submits + 1; $event.preventDefault()">
            <button type="submit" ngxTilesmithButton [loading]="loading()" (click)="clicks = clicks + 1">Save</button>
        </form>
    `,
})
class HostComponent {
    readonly loading = signal(false);
    clicks = 0;
    submits = 0;
}

describe('TilesmithButtonComponent', () => {
    it('ignores clicks and submits while loading, without being disabled', () => {
        const fixture = TestBed.createComponent(HostComponent);
        document.body.appendChild(fixture.nativeElement);
        fixture.detectChanges();
        const host = fixture.componentInstance;
        const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
        button.click();
        expect([host.clicks, host.submits]).toEqual([1, 1]);

        host.loading.set(true);
        fixture.detectChanges();
        button.focus();
        button.click();
        expect([host.clicks, host.submits]).toEqual([1, 1]);
        expect(button.getAttribute('aria-busy')).toBe('true');
        expect(document.activeElement).toBe(button);

        host.loading.set(false);
        fixture.detectChanges();
        button.click();
        expect([host.clicks, host.submits]).toEqual([2, 2]);
        expect(button.hasAttribute('aria-busy')).toBeFalse();
        fixture.nativeElement.remove();
    });
});
