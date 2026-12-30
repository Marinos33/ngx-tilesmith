import { ApplicationRef, Component, InjectionToken, Injector, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TILESMITH_ICONS } from '../icon/icon.model';
import { TilesmithDialogActionsDirective, TilesmithDialogComponent } from './dialog.component';
import { TILESMITH_DIALOG_DATA, TilesmithDialogRef } from './dialog-ref';
import { TilesmithDialog } from './dialog.service';

/** Stands in for the caller: the frame only renders content it is given. */
@Component({
    imports: [TilesmithDialogComponent, TilesmithDialogActionsDirective],
    template: `
        <ngx-tilesmith-dialog
            [title]="title()"
            [subtitle]="subtitle()"
            [icon]="icon()"
            [closable]="closable()"
            [dividers]="dividers()"
            (closed)="closedCount = closedCount + 1"
        >
            <p class="host-body">Body</p>

            @if (withActions()) {
                <div ngxTilesmithDialogActions>
                    <button type="button">Save</button>
                </div>
            }
        </ngx-tilesmith-dialog>
    `,
})
class HostComponent {
    readonly title = signal('Rename report');
    readonly subtitle = signal('');
    readonly icon = signal('');
    readonly closable = signal(true);
    readonly dividers = signal(true);
    readonly withActions = signal(false);

    closedCount = 0;
}

describe('TilesmithDialogComponent', () => {
    let fixture: ComponentFixture<HostComponent>;
    let host: HostComponent;

    function query(selector: string): HTMLElement | null {
        return fixture.nativeElement.querySelector(selector);
    }

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [HostComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(HostComponent);
        host = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(query('ngx-tilesmith-dialog')).toBeTruthy();
    });

    it('renders the title, and names the panel with it', () => {
        const title = query('.dlg-title');
        expect(title?.textContent?.trim()).toBe('Rename report');
        // The id the panel points its `aria-labelledby` at.
        expect(title?.id).toBeTruthy();
    });

    it('leaves out the heading, the subtitle and the icon until they are set', () => {
        host.title.set('');
        fixture.detectChanges();

        expect(query('.dlg-title')).toBeNull();
        expect(query('.dlg-subtitle')).toBeNull();
        expect(query('.dlg-icon')).toBeNull();
    });

    it('renders the subtitle and the icon when set', () => {
        host.subtitle.set('Visible to everyone on the team');
        host.icon.set('edit_note');
        fixture.detectChanges();

        expect(query('.dlg-subtitle')?.textContent?.trim()).toBe('Visible to everyone on the team');
        expect(query('.dlg-icon ngx-tilesmith-icon path')?.getAttribute('d')).toBe(TILESMITH_ICONS['edit_note']);
    });

    it('renders a subtitle on its own, without title, icon or close button', () => {
        host.title.set('');
        host.closable.set(false);
        host.subtitle.set('Visible to everyone on the team');
        fixture.detectChanges();

        expect(query('.dlg-subtitle')?.textContent).toContain('Visible to everyone on the team');
    });

    it('projects everything that is not the actions row into the body', () => {
        expect(query('.dlg-body .host-body')).toBeTruthy();
        expect(query('.dlg-actions')).toBeNull();
    });

    it('renders the footer only once an actions row is projected', () => {
        host.withActions.set(true);
        fixture.detectChanges();

        expect(query('.dlg-actions [ngxTilesmithDialogActions]')).toBeTruthy();
        // And it stays out of the body, wherever the caller wrote it.
        expect(query('.dlg-body [ngxTilesmithDialogActions]')).toBeNull();
    });

    describe('close button', () => {
        it('reports a press through `closed`', () => {
            query('.dlg-close')?.click();
            expect(host.closedCount).toBe(1);
        });

        it('is left out when the dialog is not closable', () => {
            host.closable.set(false);
            fixture.detectChanges();
            expect(query('.dlg-close')).toBeNull();
        });

        it('comes after the body, so the body holds the first tab stop', () => {
            const root = query('.dlg')!;
            const children = Array.from(root.children);
            expect(children.indexOf(query('.dlg-close')!)).toBeGreaterThan(
                children.indexOf(query('.dlg-body')!)
            );
        });
    });

    it('drops the dividers when asked', () => {
        expect(query('.dlg')?.classList).toContain('has-dividers');

        host.dividers.set(false);
        fixture.detectChanges();
        expect(query('.dlg')?.classList).not.toContain('has-dividers');
    });
});

describe('TilesmithDialogComponent inside a dialog', () => {
    let fixture: ComponentFixture<HostComponent>;
    let dialogRef: jasmine.SpyObj<TilesmithDialogRef>;

    beforeEach(async () => {
        dialogRef = jasmine.createSpyObj<TilesmithDialogRef>('TilesmithDialogRef', ['close', '_labelWith']);

        await TestBed.configureTestingModule({
            imports: [HostComponent],
            providers: [{ provide: TilesmithDialogRef, useValue: dialogRef }],
        }).compileComponents();

        fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
    });

    it('closes the panel with no result when the close button is pressed', () => {
        fixture.nativeElement.querySelector('.dlg-close').click();
        expect(dialogRef.close).toHaveBeenCalledWith();
    });
});

describe('TilesmithDialog', () => {
    @Component({
        imports: [TilesmithDialogComponent],
        template: `<ngx-tilesmith-dialog title="Rename"><input [value]="data.name" /></ngx-tilesmith-dialog>`,
    })
    class OpenedComponent {
        readonly data = inject<{ name: string }>(TILESMITH_DIALOG_DATA);
        readonly ref = inject<TilesmithDialogRef<OpenedComponent, string>>(TilesmithDialogRef);
    }

    const panel = (): HTMLElement | null => document.querySelector('ngx-tilesmith-dialog-container');

    async function open(config: Record<string, unknown> = {}): Promise<TilesmithDialogRef<OpenedComponent, string>> {
        const ref = TestBed.inject(TilesmithDialog).open<OpenedComponent, string>(OpenedComponent, { data: { name: 'Q3' }, ...config });
        await settle();
        return ref;
    }

    async function settle(): Promise<void> {
        TestBed.inject(ApplicationRef).tick();
        await new Promise((resolve) => setTimeout(resolve));
        TestBed.inject(ApplicationRef).tick();
    }

    afterEach(() => TestBed.inject(TilesmithDialog).closeAll());

    it('names the panel with the title and starts on the first field, with the data', async () => {
        await open();

        const id = panel()!.getAttribute('aria-labelledby')!;
        expect(document.getElementById(id)?.textContent?.trim()).toBe('Rename');
        expect((document.activeElement as HTMLInputElement).value).toBe('Q3');
    });

    it('hands back what the opened component closes with', async () => {
        const ref = await open();
        const results: unknown[] = [];
        ref.afterClosed().subscribe((result) => results.push(result));

        ref.componentInstance!.ref.close('Q4');

        expect(results).toEqual(['Q4']);
        expect(panel()).toBeNull();
    });

    it('ignores the backdrop when disableClose is set', async () => {
        await open({ disableClose: true });
        document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();

        expect(panel()).not.toBeNull();
    });
});

const ROUTE_SERVICE = new InjectionToken<string>('provided by a route');

@Component({ template: '{{ service }}' })
class InjectingDialogComponent {
    readonly service = inject(ROUTE_SERVICE);
}

describe('TilesmithDialog injector', () => {
    it('gives the opened component the services of the caller', () => {
        const injector = Injector.create({ parent: TestBed.inject(Injector), providers: [{ provide: ROUTE_SERVICE, useValue: 'of the route' }] });
        const ref = TestBed.inject(TilesmithDialog).open(InjectingDialogComponent, { injector });
        TestBed.inject(ApplicationRef).tick();
        expect(document.querySelector('.cdk-overlay-container')?.textContent).toContain('of the route');
        ref.close();
    });
});
