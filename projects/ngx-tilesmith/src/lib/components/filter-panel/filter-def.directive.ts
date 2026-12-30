import { Directive, TemplateRef, inject, input } from '@angular/core';
import { TilesmithFilterOnChange, TilesmithFilterChoice } from './filter-panel.model';

/** Context of a custom field template: `let-value let-setValue="setValue"`. */
export interface TilesmithFilterFieldContext {
    $implicit: (string | number)[];
    setValue: (value: (string | number)[]) => void;
}

/**
 * Declares one filter of an `<ngx-tilesmith-filter-panel>`. As an element it renders a multi-select
 * on `options`; as an `<ng-template>` its content replaces that field.
 */
@Directive({
    selector: 'ngx-tilesmith-filter-def, ng-template[ngxTilesmithFilterDef]',
})
export class TilesmithFilterDefDirective {
    readonly key = input.required<string>();
    readonly label = input.required<string>();
    /** Shown by default (2 or 3 per page). */
    readonly main = input<boolean>(false);
    /** Choices of the default multi-select; also gives chips their label. */
    readonly options = input<TilesmithFilterChoice[]>([]);
    /** Dependency hook, called when this field changes in the draft. */
    readonly onChange = input<TilesmithFilterOnChange | undefined>(undefined);

    /** Set only on the `<ng-template>` form. */
    readonly template = inject<TemplateRef<TilesmithFilterFieldContext>>(TemplateRef, { optional: true });

    /** Types `let-value let-setValue="setValue"` in strict templates. */
    static ngTemplateContextGuard(
        _directive: TilesmithFilterDefDirective,
         
        _context: unknown,
    ): _context is TilesmithFilterFieldContext {
        return true;
    }
}
