import { CdkMenu } from '@angular/cdk/menu';
import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The surface of the library's dropdown menus. Internal: holds native buttons or links with `cdkMenuItem`. */
@Component({
    selector: 'ngx-tilesmith-menu',
    template: '<ng-content />',
    styleUrl: './menu.component.scss',
    hostDirectives: [CdkMenu],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithMenuComponent {}
