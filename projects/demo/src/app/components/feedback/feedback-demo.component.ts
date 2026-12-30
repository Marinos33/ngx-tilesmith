import { Component, inject, signal } from '@angular/core';
import { TilesmithConfirm, TilesmithToastPosition, TilesmithToast } from 'ngx-tilesmith';

@Component({
    selector: 'app-feedback-demo',
    imports: [],
    templateUrl: './feedback-demo.component.html',
    styleUrl: './feedback-demo.component.scss',
})
export class FeedbackDemoComponent {
    private readonly toast = inject(TilesmithToast);
    private readonly confirm = inject(TilesmithConfirm);

    readonly lastAnswer = signal<string>('—');
    readonly deletedCount = signal(0);

    readonly positions: TilesmithToastPosition[] = [
        'bottom-right',
        'bottom-center',
        'bottom-left',
        'top-right',
        'top-center',
        'top-left',
    ];

    showSuccess(): void {
        this.toast.success('Invoice #4021 saved');
    }

    showWarning(): void {
        this.toast.warning('Two attachments exceed 10 MB and were skipped', {
            title: 'Partial upload',
        });
    }

    showError(): void {
        // Errors do not close themselves — see the duration note in the docs.
        this.toast.error('Could not reach the billing service', {
            title: 'Save failed',
            action: { label: 'Retry', run: () => this.toast.info('Retrying…') },
        });
    }

    showInfo(): void {
        this.toast.info('Export queued — you will get an email when it is ready');
    }

    showStack(): void {
        this.toast.success('Invoice #4021 saved');
        this.toast.info('Export queued');
        this.toast.warning('Two attachments were skipped');
        this.toast.error('Could not reach the billing service');
    }

    showWithUndo(): void {
        this.deletedCount.update((n) => n + 1);
        this.toast.success('Invoice moved to trash', {
            action: {
                label: 'Undo',
                run: () => {
                    this.deletedCount.update((n) => Math.max(0, n - 1));
                    this.toast.info('Restored');
                },
            },
        });
    }

    dismissAll(): void {
        this.toast.dismissAll();
    }

    async askConfirm(): Promise<void> {
        const ok = await this.confirm.ask({
            title: 'Publish this page?',
            message: 'Visitors see it immediately. You can still edit it afterwards.',
            confirmLabel: 'Publish',
        });
        this.lastAnswer.set(ok ? 'confirmed' : 'cancelled');
        if (ok) this.toast.success('Page published');
    }

    async askDanger(): Promise<void> {
        const ok = await this.confirm.ask({
            title: 'Delete invoice #4021?',
            message: 'The invoice and its attachments are removed. This cannot be undone.',
            danger: true,
        });
        this.lastAnswer.set(ok ? 'confirmed' : 'cancelled');
        if (ok) this.toast.success('Invoice deleted');
    }

    async askMinimal(): Promise<void> {
        const ok = await this.confirm.ask({ title: 'Discard your changes?' });
        this.lastAnswer.set(ok ? 'confirmed' : 'cancelled');
    }
}
