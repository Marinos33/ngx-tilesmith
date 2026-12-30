import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TilesmithToast, provideTilesmithToasts } from './toast.service';

describe('TilesmithToast', () => {
    let toast: TilesmithToast;

    beforeEach(() => {
        jasmine.clock().install();
        TestBed.configureTestingModule({ providers: [provideTilesmithToasts({ max: 2, durations: { success: 1000 } })] });
        toast = TestBed.inject(TilesmithToast);
    });

    afterEach(() => jasmine.clock().uninstall());

    const live = () => toast.toasts().filter((t) => !t.leaving).map((t) => t.config.message);

    it('closes a success by itself but keeps an error up', () => {
        toast.success('saved');
        toast.error('failed');
        jasmine.clock().tick(1200);

        expect(live()).toEqual(['failed']);
    });

    it('drops the oldest toast past the cap', () => {
        ['a', 'b', 'c'].forEach((message) => toast.error(message));

        expect(live()).toEqual(['b', 'c']);
    });

    it('always leaves room for the latest toast', () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ providers: [provideTilesmithToasts({ max: 0 })] });
        toast = TestBed.inject(TilesmithToast);
        toast.error('failed');

        expect(live()).toEqual(['failed']);
    });

    it('runs an action once, even when clicked again during the exit transition', () => {
        const run = jasmine.createSpy('run');
        toast.info('deleted', { action: { label: 'Undo', run } });
        toast.runAction(toast.toasts()[0]);
        toast.runAction(toast.toasts()[0]);

        expect(run).toHaveBeenCalledTimes(1);
    });

    it('runs a keepOpen action every time and leaves the toast up', () => {
        const run = jasmine.createSpy('run');
        toast.info('retry', { duration: 0, action: { label: 'Retry', run, keepOpen: true } });
        toast.runAction(toast.toasts()[0]);
        toast.runAction(toast.toasts()[0]);

        expect(run).toHaveBeenCalledTimes(2);
        expect(live()).toEqual(['retry']);
    });
});

describe('TilesmithToast timers', () => {
    let toast: TilesmithToast;

    beforeEach(() => {
        jasmine.clock().install();
        jasmine.clock().mockDate();
        TestBed.configureTestingModule({ providers: [provideTilesmithToasts({ durations: { success: 3000 } })] });
        toast = TestBed.inject(TilesmithToast);
    });

    afterEach(() => jasmine.clock().uninstall());

    const live = () => toast.toasts().filter((t) => !t.leaving).map((t) => t.config.message);

    it('wait while they are held, then run for the time that was left', () => {
        toast.success('saved');
        jasmine.clock().tick(1000);
        toast.setPaused(true);
        toast.success('sent');
        jasmine.clock().tick(60000);
        expect(live()).toEqual(['saved', 'sent']);

        toast.setPaused(false);
        jasmine.clock().tick(1900);
        expect(live()).toEqual(['saved', 'sent']);
        jasmine.clock().tick(200);
        expect(live()).toEqual(['sent']);
        jasmine.clock().tick(1000);
        expect(live()).toEqual([]);
    });

    it('are held by the pointer and by the focus', () => {
        toast.success('saved', { dismissible: true });
        TestBed.inject(ApplicationRef).tick();
        const host = document.querySelector<HTMLElement>('ngx-tilesmith-toast-host')!;
        host.dispatchEvent(new PointerEvent('pointerenter'));
        jasmine.clock().tick(5000);
        host.querySelector('button')!.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        host.dispatchEvent(new PointerEvent('pointerleave'));
        jasmine.clock().tick(5000);
        expect(live()).toEqual(['saved']);

        host.querySelector('button')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
        jasmine.clock().tick(3100);
        expect(live()).toEqual([]);
    });
});
