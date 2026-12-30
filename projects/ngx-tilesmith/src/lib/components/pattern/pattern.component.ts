import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

interface Tile {
    d: string;
    /** 1 to 4, one per colour variable. */
    color: number;
}

let nextId = 0;

/** A quarter disc filling the tile at (x, y), centred on one of its corners. */
function quarterDisc(x: number, y: number, size: number, corner: number): string {
    const [cx, cy] = [corner % 2 === 0 ? x : x + size, corner < 2 ? y : y + size];
    const [dx, dy] = [corner % 2 === 0 ? size : -size, corner < 2 ? size : -size];
    const sweep = dx * dy > 0 ? 1 : 0;
    return `M${cx} ${cy}h${dx}A${size} ${size} 0 0 ${sweep} ${cx} ${cy + dy}z`;
}

/** The same numbers for the same seed, so a page looks the same on each visit and on the server. */
function randomFrom(seed: number): () => number {
    let state = seed;
    return () => {
        state = (state * 48271 + 11) % 2147483647;
        return state / 2147483647;
    };
}

/**
 * A band of quarter-disc tiles, for a header, an empty page or a welcome screen. Decorative: hidden from
 * assistive technology. It fills the width it is given and repeats every `columns` tiles.
 */
@Component({
    selector: 'ngx-tilesmith-pattern',
    template: `
        <svg width="100%" [attr.height]="rows() * tileSize()" focusable="false">
            <defs>
                <pattern
                    [attr.id]="id"
                    patternUnits="userSpaceOnUse"
                    [attr.width]="columns() * tileSize()"
                    [attr.height]="rows() * tileSize()"
                >
                    @for (tile of tiles(); track $index) {
                        <path [attr.d]="tile.d" [attr.class]="'color-' + tile.color" />
                    }
                </pattern>
            </defs>
            <rect width="100%" height="100%" [attr.fill]="'url(#' + id + ')'" />
        </svg>
    `,
    styleUrl: './pattern.component.scss',
    host: { 'aria-hidden': 'true' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithPatternComponent {
    readonly rows = input<number>(2);
    /** Tiles before the band repeats itself. */
    readonly columns = input<number>(10);
    /** Side of a tile, in pixels. */
    readonly tileSize = input<number>(30);
    /** Another number gives another arrangement. */
    readonly seed = input<number>(7);

    protected readonly id = `ngx-tilesmith-pattern-${nextId++}`;

    protected readonly tiles = computed<Tile[]>(() => {
        const [rows, columns, size] = [this.rows(), this.columns(), this.tileSize()];
        const random = randomFrom(this.seed());
        const colors: number[] = [];
        return Array.from({ length: rows * columns }, (_, index) => {
            const [column, row] = [index % columns, Math.floor(index / columns)];
            // Two tiles of one colour side by side would read as a blot, also where the band repeats.
            const taken = [
                column > 0 ? colors[index - 1] : undefined,
                column === columns - 1 && columns > 2 ? colors[index - column] : undefined,
                colors[index - columns],
            ];
            const free = [1, 2, 3, 4].filter((color) => !taken.includes(color));
            const color = free[Math.floor(random() * free.length)];
            colors.push(color);
            return { color, d: quarterDisc(column * size, row * size, size, Math.floor(random() * 4)) };
        });
    });
}
