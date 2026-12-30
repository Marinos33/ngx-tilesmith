import { TestBed } from '@angular/core/testing';
import { TilesmithEmptyStateComponent } from './empty-state.component';

describe('TilesmithEmptyStateComponent', () => {
    function create(inputs: Record<string, unknown>) {
        const fixture = TestBed.createComponent(TilesmithEmptyStateComponent);
        for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return fixture;
    }

    it('shows its texts, and no button without a label for it', () => {
        const el: HTMLElement = create({ title: 'No returns', message: 'Nothing came back.' }).nativeElement;
        expect(el.textContent).toContain('No returns');
        expect(el.textContent).toContain('Nothing came back.');
        expect(el.querySelector('button')).toBeNull();
    });

    it('reports its button', () => {
        const fixture = create({ title: 'No returns', actionLabel: 'Add one' });
        const pressed = jasmine.createSpy('action');
        fixture.componentInstance.action.subscribe(pressed);
        fixture.nativeElement.querySelector('button').click();
        expect(pressed).toHaveBeenCalledTimes(1);
    });
});
