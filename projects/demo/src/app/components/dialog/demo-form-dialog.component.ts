import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
    TilesmithDialogActionsDirective,
    TilesmithDialogComponent,
    TILESMITH_DIALOG_DATA,
    TilesmithButtonComponent,
    TilesmithDialogRef,
    TilesmithSelectLookupComponent,
} from 'ngx-tilesmith';

export interface Project {
    name: string;
    visibility: string;
}

/** The dialog opened by "Edit project" — a form that closes with a value. */
@Component({
    selector: 'app-demo-form-dialog',
    imports: [
        TilesmithButtonComponent,
        TilesmithDialogComponent,
        TilesmithDialogActionsDirective,
        FormsModule,
        TilesmithSelectLookupComponent,
    ],
    template: `
        <ngx-tilesmith-dialog
            title="Edit project"
            subtitle="Everyone who can see the project gets the new name."
            icon="edit_note"
        >
            <div class="fd-fields">
                <label class="fd-field">
                    Name
                    <input [ngModel]="name()" (ngModelChange)="name.set($event)" />
                </label>

                <ngx-tilesmith-select-lookup
                    label="Visible to"
                    [items]="visibilities"
                    [valueKey]="itself"
                    [displayKey]="itself"
                    [allowNone]="false"
                    [ngModel]="visibility()"
                    (ngModelChange)="visibility.set($event)"
                />
            </div>

            <div ngxTilesmithDialogActions>
                <button ngxTilesmithButton="outline" type="button" (click)="ref.close()">Cancel</button>
                <button ngxTilesmithButton type="button" [disabled]="!name().trim()" (click)="save()">
                    Save
                </button>
            </div>
        </ngx-tilesmith-dialog>
    `,
    styles: `
        .fd-fields {
            display: grid;
            gap: 14px;
            padding-top: 4px;
        }

        .fd-field {
            display: grid;
            gap: 6px;
            font-size: 0.8125rem;
            font-weight: 600;
        }

        .fd-field input {
            box-sizing: border-box;
            height: 44px;
            padding: 0 12px;
            border: 0;
            border-bottom: 2px solid var(--ngx-tilesmith-ink);
            border-radius: 0 12px 0 0;
            background: var(--ngx-tilesmith-field);
            color: inherit;
            font: inherit;
            font-size: 0.9375rem;
            font-weight: 400;
        }

        .fd-field input:focus {
            outline: 2px solid var(--ngx-tilesmith-primary);
            outline-offset: -2px;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoFormDialogComponent {
    readonly ref = inject<TilesmithDialogRef<DemoFormDialogComponent, Project>>(TilesmithDialogRef);
    private readonly data = inject<Project>(TILESMITH_DIALOG_DATA);

    readonly visibilities = ['Private', 'Team', 'Clients'];
    readonly itself = (option: string): string => option;

    readonly name = signal(this.data.name);
    readonly visibility = signal(this.data.visibility);

    save(): void {
        this.ref.close({ name: this.name().trim(), visibility: this.visibility() });
    }
}
