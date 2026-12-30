import { CdkDialogContainer } from '@angular/cdk/dialog';
import { CdkPortalOutlet } from '@angular/cdk/portal';
import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The surface every library dialog is rendered in. Internal: focus and ARIA come from the CDK container. */
@Component({
    selector: 'ngx-tilesmith-dialog-container',
    imports: [CdkPortalOutlet],
    template: '<ng-template cdkPortalOutlet />',
    styleUrl: './dialog-container.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithDialogContainerComponent extends CdkDialogContainer {}
