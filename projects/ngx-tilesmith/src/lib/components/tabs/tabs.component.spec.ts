import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithTabComponent } from './tab.component';
import { TilesmithTabsComponent } from './tabs.component';

@Component({
    imports: [TilesmithTabComponent, TilesmithTabsComponent],
    template: `
        <ngx-tilesmith-tabs label="Invoice" [(selected)]="open">
            <ngx-tilesmith-tab label="Closed" value="closed" [disabled]="true">Closed panel</ngx-tilesmith-tab>
            <ngx-tilesmith-tab label="Lines" value="lines" [badge]="0">Lines panel</ngx-tilesmith-tab>
            @if (hasClient()) {
                <ngx-tilesmith-tab label="Client">Client panel</ngx-tilesmith-tab>
            }
        </ngx-tilesmith-tabs>
    `,
})
class HostComponent {
    readonly open = signal('');
    readonly hasClient = signal(true);
}

describe('TilesmithTabsComponent', () => {
    let fixture: ComponentFixture<HostComponent>;
    const tabs = () => Array.from(fixture.nativeElement.querySelectorAll('[role=tab]')) as HTMLElement[];
    const openTab = () => tabs().find((tab) => tab.getAttribute('aria-selected') === 'true')?.textContent?.trim();
    const shownText = () => fixture.nativeElement.querySelector('[role=tabpanel]:not([inert])')?.textContent.trim();

    async function settle(): Promise<void> {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    }

    beforeEach(async () => {
        fixture = TestBed.createComponent(HostComponent);
        document.body.appendChild(fixture.nativeElement);
        await settle();
    });

    it('opens the first enabled tab by itself, without calling it a choice', () => {
        expect(openTab()).toContain('Lines');
        expect(shownText()).toBe('Lines panel');
        expect(fixture.componentInstance.open()).toBe('');
    });

    it('names the row of tabs and links each tab to its panel', () => {
        expect(fixture.nativeElement.querySelector('[role=tablist]').getAttribute('aria-label')).toBe('Invoice');
        const panel = document.getElementById(tabs()[1].getAttribute('aria-controls')!);
        expect(panel?.getAttribute('aria-labelledby')).toBe(tabs()[1].id);
    });

    it('opens a tab on click and reports its value, its position when it has none', async () => {
        tabs()[2].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        tabs()[2].click();
        await settle();
        expect(shownText()).toBe('Client panel');
        expect(fixture.componentInstance.open()).toBe('2');
    });

    it('follows the caller', async () => {
        fixture.componentInstance.open.set('2');
        await settle();
        expect(openTab()).toBe('Client');
    });

    it('goes back to the first enabled tab when the open one is removed', async () => {
        fixture.componentInstance.open.set('2');
        await settle();
        fixture.componentInstance.hasClient.set(false);
        await settle();
        expect(openTab()).toContain('Lines');
    });

    it('shows a badge of 0', () => {
        expect(tabs()[1].querySelector('.tabs-badge')?.textContent).toBe('0');
        expect(tabs()[2].querySelector('.tabs-badge')).toBeNull();
    });
});
