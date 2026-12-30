import { ChangeDetectionStrategy, Component, TemplateRef, input, viewChild } from '@angular/core';

/** One tab of an `ngx-tilesmith-tabs`: its label, and as projected content what it shows once selected. */
@Component({
    selector: 'ngx-tilesmith-tab',
    template: '<ng-template><ng-content /></ng-template>',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithTabComponent {
    readonly label = input.required<string>();
    /** What `selected` holds while this tab is open. Its position ('0', '1', ...) when left out. */
    readonly value = input<string>('');
    readonly icon = input<string>('');
    /** Small trailing indicator: a count or a short label. */
    readonly badge = input<string | number | undefined>(undefined);
    readonly disabled = input<boolean>(false);

    readonly content = viewChild.required(TemplateRef);
}
