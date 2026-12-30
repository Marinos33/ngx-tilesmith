import { Directive, TemplateRef, inject, input } from '@angular/core';

/** Context handed to an `ngxTilesmithDetailDef` template. `$implicit` is the row. */
export interface TilesmithDetailContext<T = unknown> {
    $implicit: T;
    row: T;
}

/**
 * Marks an `<ng-template ngxTilesmithDetailDef let-row>` as the expandable detail of every grid row.
 * It adds an expand button column and renders in a full-width row under the opened one.
 * Several rows can be open at once; they all close when the grid gets new `data`.
 */
@Directive({
    selector: 'ng-template[ngxTilesmithDetailDef]',
})
export class TilesmithDetailDefDirective<T = unknown> {
    /**
     * Type anchor, not behavior: bind the same array you pass to the grid's
     * `data` and `let-row` is typed as your row instead of `unknown`.
     */
    readonly ngxTilesmithDetailDefFor = input<readonly T[] | undefined>(undefined);

    readonly template = inject<TemplateRef<TilesmithDetailContext<T>>>(TemplateRef);

    /** Lets the template's `let-` variables be type-checked against the row type. */
    static ngTemplateContextGuard<T>(
        _directive: TilesmithDetailDefDirective<T>,
         
        _context: unknown,
    ): _context is TilesmithDetailContext<T> {
        return true;
    }
}
