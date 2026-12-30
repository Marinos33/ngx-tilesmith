import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TilesmithDialog } from '../dialog/dialog.service';
import { TilesmithConfirm } from './confirm-dialog.service';

describe('TilesmithConfirm', () => {
    afterEach(() => TestBed.inject(TilesmithDialog).closeAll());

    it('names the dialog with the question, so a screen reader announces what is being asked', () => {
        void TestBed.inject(TilesmithConfirm).ask({ title: 'Delete invoice 12?' });
        TestBed.inject(ApplicationRef).tick();

        const container = document.querySelector('ngx-tilesmith-dialog-container') as HTMLElement;
        const labelledBy = container.getAttribute('aria-labelledby');
        const name =
            container.getAttribute('aria-label') ??
            (labelledBy ? document.getElementById(labelledBy)?.textContent : null);

        expect(name?.trim()).toBe('Delete invoice 12?');
    });

    it('describes the dialog with its message, when there is one', () => {
        const confirm = TestBed.inject(TilesmithConfirm);
        void confirm.ask({ title: 'Delete invoice 12?', message: 'This cannot be undone.' });
        void confirm.ask({ title: 'Sure?' });
        TestBed.inject(ApplicationRef).tick();

        const described = Array.from(document.querySelectorAll('ngx-tilesmith-dialog-container')).map((container) => {
            const id = container.getAttribute('aria-describedby');
            return id && document.getElementById(id)?.textContent?.trim();
        });
        expect(described).toEqual(['This cannot be undone.', null]);
    });

    it('answers true only when the confirm button is pressed', async () => {
        const answer = (selector: string): Promise<boolean> => {
            const result = TestBed.inject(TilesmithConfirm).ask({ title: 'Sure?' });
            TestBed.inject(ApplicationRef).tick();
            document.querySelector<HTMLElement>(selector)!.click();
            return result;
        };

        expect(await answer('.confirm-accept')).toBeTrue();
        expect(await answer('.confirm-cancel')).toBeFalse();
        expect(await answer('.cdk-overlay-backdrop')).toBeFalse();
    });
});
