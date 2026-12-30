import { Directive, TemplateRef, inject, input } from '@angular/core';

/**
 * Context handed to an `ngxTilesmithCellDef` template. `$implicit` is the row (`let-row`); `value` is what
 * the column's `cell()` would have printed, for templates that only wrap that text.
 */
export interface TilesmithCellContext<T = unknown> {
    $implicit: T;
    row: T;
    /** Result of the column definition's `cell(row)`. */
    value: string;
    /** The column this cell belongs to. */
    columnDef: string;
}

/**
 * Marks an `<ng-template>` as the renderer of one grid column; the attribute's value is its `columnDef`.
 * The column keeps its `cell()`, which the `value` context key still reads.
 * Sorting reads `row[columnDef]`, not `cell()`.
 */
@Directive({
    selector: 'ng-template[ngxTilesmithCellDef]',
})
export class TilesmithCellDefDirective<T = unknown> {
    /** `columnDef` of the column this template renders. */
    readonly ngxTilesmithCellDef = input.required<string>();

    /**
     * Type anchor, not behavior: bind the grid's `data` array and `let-row` is typed as your row.
     * Angular cannot infer it from the grid. Without it the template still renders, with `row` untyped.
     */
    readonly ngxTilesmithCellDefFor = input<readonly T[] | undefined>(undefined);

    readonly template = inject<TemplateRef<TilesmithCellContext<T>>>(TemplateRef);

    /** Lets the template's `let-` variables be type-checked against the row type. */
    static ngTemplateContextGuard<T>(
        _directive: TilesmithCellDefDirective<T>,
         
        _context: unknown,
    ): _context is TilesmithCellContext<T> {
        return true;
    }
}
