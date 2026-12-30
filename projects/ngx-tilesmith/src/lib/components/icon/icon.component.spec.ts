import { TestBed } from '@angular/core/testing';
import { TilesmithIconComponent } from './icon.component';
import { TILESMITH_ICONS, provideTilesmithIcons } from './icon.model';

describe('TilesmithIconComponent', () => {
    function create(name: string): HTMLElement {
        const fixture = TestBed.createComponent(TilesmithIconComponent);
        fixture.componentRef.setInput('name', name);
        fixture.detectChanges();
        return fixture.nativeElement;
    }

    it('draws an icon of the library', () => {
        expect(create('close').querySelector('svg path')).not.toBeNull();
    });

    it('has only paths that a browser can draw', () => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.append(path);
        document.body.append(svg);
        for (const [name, d] of Object.entries(TILESMITH_ICONS)) {
            path.setAttribute('d', d);
            const { x, y, width, height } = path.getBBox();
            expect(path.getTotalLength()).withContext(name).toBeGreaterThan(0);
            expect(Math.min(x, y) >= 0 && x + width <= 24 && y + height <= 24).withContext(`${name} leaves its box`).toBeTrue();
        }
        svg.remove();
    });

    it('draws the paths given by the application', () => {
        TestBed.configureTestingModule({ providers: [provideTilesmithIcons({ paths: { rocket: 'M1 1h2' } })] });
        expect(create('rocket').querySelector('path')?.getAttribute('d')).toBe('M1 1h2');
    });

    it('leaves any other name to the icon font, names of object members included', () => {
        for (const name of ['anchor', 'constructor']) {
            const el = create(name);
            expect(el.querySelector('svg')).toBeNull();
            expect(el.textContent?.trim()).toBe(name);
        }
    });
});
