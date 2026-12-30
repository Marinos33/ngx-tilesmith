import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
    TilesmithDialogActionsDirective,
    TilesmithDialogComponent,
    TILESMITH_DIALOG_DATA,
    TilesmithButtonComponent,
    TilesmithDialogRef,
} from 'ngx-tilesmith';

export interface NotesDialogData {
    title: string;
    subtitle: string;
    paragraphs: number;
}

/**
 * The read-only dialog: a long body, so the header and the footer stay put
 * while the text scrolls between them.
 */
@Component({
    selector: 'app-demo-notes-dialog',
    imports: [TilesmithButtonComponent, TilesmithDialogComponent, TilesmithDialogActionsDirective],
    template: `
        <ngx-tilesmith-dialog [title]="data.title" [subtitle]="data.subtitle" icon="article">
            @for (paragraph of paragraphs; track $index) {
                <p>{{ paragraph }}</p>
            }

            <div ngxTilesmithDialogActions>
                <button ngxTilesmithButton="outline" type="button" (click)="ref.close()">Close</button>
                <button ngxTilesmithButton type="button" (click)="ref.close('read')">
                    Mark as read
                </button>
            </div>
        </ngx-tilesmith-dialog>
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoNotesDialogComponent {
    readonly ref = inject<TilesmithDialogRef<DemoNotesDialogComponent, string>>(TilesmithDialogRef);
    protected readonly data = inject<NotesDialogData>(TILESMITH_DIALOG_DATA);

    protected readonly paragraphs = Array.from(
        { length: this.data.paragraphs },
        (_, i) =>
            `Paragraph ${i + 1}. The team went through the plan and agreed on the next steps, ` +
            `with the first samples expected the following week. The budget is still being ` +
            `reviewed, so the figures may move until the end of the month.`
    );
}
