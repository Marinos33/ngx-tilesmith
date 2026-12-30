import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithTooltipDirective } from './tooltip.directive';

@Component({
    imports: [TilesmithTooltipDirective],
    template: `<button type="button" [attr.aria-label]="name()" [ngxTilesmithTooltip]="text()">x</button>`,
})
class HostComponent {
    readonly text = signal('Refresh');
    readonly name = signal<string | null>(null);
}

describe('TilesmithTooltipDirective', () => {
    let fixture: ComponentFixture<HostComponent>;
    let button: HTMLButtonElement;
    const bubble = (): HTMLElement | null => document.querySelector('ngx-tilesmith-tooltip');

    beforeEach(() => {
        jasmine.clock().install();
        fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        button = fixture.nativeElement.querySelector('button');
    });

    afterEach(() => jasmine.clock().uninstall());

    function hover(): void {
        button.dispatchEvent(new Event('mouseenter'));
        jasmine.clock().tick(400);
        TestBed.tick();
    }

    it('shows after a delay and goes with the pointer', () => {
        button.dispatchEvent(new Event('mouseenter'));
        jasmine.clock().tick(100);
        expect(bubble()).toBeNull();

        hover();
        expect(bubble()?.textContent).toBe('Refresh');

        button.dispatchEvent(new Event('mouseleave'));
        expect(bubble()).toBeNull();
    });

    it('follows its text while it is shown, and closes when it is emptied', () => {
        hover();
        fixture.componentInstance.text.set('Refreshing');
        fixture.detectChanges();
        TestBed.tick();
        expect(bubble()?.textContent).toBe('Refreshing');

        fixture.componentInstance.text.set('');
        fixture.detectChanges();
        expect(bubble()).toBeNull();
    });

    it('describes the element, unless it is already named that way', () => {
        expect(button.getAttribute('aria-describedby')).toBeTruthy();

        const named = TestBed.createComponent(HostComponent);
        named.componentInstance.name.set('Refresh');
        named.detectChanges();
        expect(named.nativeElement.querySelector('button').getAttribute('aria-describedby')).toBeNull();
    });
});
