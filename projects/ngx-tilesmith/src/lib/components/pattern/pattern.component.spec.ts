import { TestBed } from '@angular/core/testing';
import { TilesmithPatternComponent } from './pattern.component';

describe('TilesmithPatternComponent', () => {
    function tiles(inputs: Record<string, unknown>): string[] {
        const fixture = TestBed.createComponent(TilesmithPatternComponent);
        for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
        fixture.detectChanges();
        return Array.from(fixture.nativeElement.querySelectorAll('path') as SVGPathElement[]).map((path) => path.getAttribute('class') + path.getAttribute('d')!);
    }

    it('draws rows x columns tiles', () => {
        expect(tiles({ rows: 3, columns: 5 }).length).toBe(15);
    });

    it('draws the same tiles for the same seed, others for another', () => {
        expect(tiles({ seed: 4 })).toEqual(tiles({ seed: 4 }));
        expect(tiles({ seed: 4 })).not.toEqual(tiles({ seed: 5 }));
    });

    it('never puts one colour on two neighbours, also where the band repeats', () => {
        const [rows, columns] = [4, 7];
        const colors = tiles({ rows, columns, seed: 9 }).map((tile) => tile.slice(0, 7));
        for (let i = 0; i < colors.length; i++) {
            const right = i % columns === columns - 1 ? i - columns + 1 : i + 1;
            expect(colors[i]).not.toBe(colors[right]);
            if (i + columns < colors.length) expect(colors[i]).not.toBe(colors[i + columns]);
        }
    });

    it('gives each instance its own pattern id', () => {
        const id = () => {
            const fixture = TestBed.createComponent(TilesmithPatternComponent);
            fixture.detectChanges();
            return fixture.nativeElement.querySelector('pattern').id;
        };
        expect(id()).not.toBe(id());
    });
});
