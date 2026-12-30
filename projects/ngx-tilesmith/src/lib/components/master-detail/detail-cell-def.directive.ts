import { Directive, TemplateRef, inject, input } from '@angular/core';
import { TilesmithCellContext } from '../grid/grid-cell-def.directive';

/** `ngxTilesmithCellDef` for a column of the detail grid of `ngx-tilesmith-master-detail`. */
@Directive({
    selector: 'ng-template[ngxTilesmithDetailCellDef]',
})
export class TilesmithDetailCellDefDirective<D = unknown> {
    /** `columnDef` of the detail column this template renders. */
    readonly ngxTilesmithDetailCellDef = input.required<string>();

    /** Type anchor, not behavior: bind an array of detail rows and `let-row` is typed as one of them. */
    readonly ngxTilesmithDetailCellDefFor = input<readonly D[] | undefined>(undefined);

    readonly template = inject<TemplateRef<TilesmithCellContext<D>>>(TemplateRef);

    static ngTemplateContextGuard<D>(
        _directive: TilesmithDetailCellDefDirective<D>,
        _context: unknown,
    ): _context is TilesmithCellContext<D> {
        return true;
    }
}
