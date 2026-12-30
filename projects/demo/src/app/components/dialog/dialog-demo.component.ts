import { Component, inject, signal } from '@angular/core';
import {
    TilesmithDialogActionsDirective,
    TilesmithDialogComponent,
    TilesmithButtonComponent,
    TilesmithDialog,
    TilesmithDialogSize,
    TilesmithToast,
} from 'ngx-tilesmith';

import { NotesDialogData, DemoNotesDialogComponent } from './demo-notes-dialog.component';
import { DemoFormDialogComponent, Project } from './demo-form-dialog.component';

@Component({
    selector: 'app-dialog-demo',
    imports: [
        TilesmithButtonComponent,
        TilesmithDialogComponent,
        TilesmithDialogActionsDirective,
    ],
    templateUrl: './dialog-demo.component.html',
    styleUrl: './dialog-demo.component.scss',
})
export class DialogDemoComponent {
    private readonly dialog = inject(TilesmithDialog);
    private readonly toast = inject(TilesmithToast);

    /** The record the form dialog edits, so a save is visible on the page. */
    readonly project = signal<Project>({ name: 'Office refit', visibility: 'Clients' });

    readonly lastResult = signal<string>('—');

    openNotes(size: TilesmithDialogSize): void {
        const data: NotesDialogData = {
            title: 'Kick-off meeting',
            subtitle: 'Office refit — 4 September 2026',
            // Enough text to push the body past the panel, which is the point
            // of the large one: the header and footer do not move.
            paragraphs: size === 'sm' ? 2 : 8,
        };

        this.dialog
            .openForResult<DemoNotesDialogComponent, string, NotesDialogData>(
                DemoNotesDialogComponent,
                { data, size }
            )
            .then((result) => {
                this.lastResult.set(result ? `notes: ${result}` : 'dismissed');
                if (result) this.toast.success('Notes marked as read');
            });
    }

    async editProject(): Promise<void> {
        const result = await this.dialog.openForResult<DemoFormDialogComponent, Project, Project>(
            DemoFormDialogComponent,
            { data: this.project(), size: 'sm' }
        );

        this.lastResult.set(result ? `saved: ${result.name}` : 'dismissed');
        if (result) {
            this.project.set(result);
            this.toast.success('Project updated');
        }
    }

    /** Same dialog, no way out but the buttons. */
    async editProjectBlocking(): Promise<void> {
        const result = await this.dialog.openForResult<DemoFormDialogComponent, Project, Project>(
            DemoFormDialogComponent,
            { data: this.project(), size: 'sm', disableClose: true }
        );

        this.lastResult.set(result ? `saved: ${result.name}` : 'cancelled');
        if (result) this.project.set(result);
    }
}
