import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
    DestroyRef,
    EnvironmentProviders,
    Injectable,
    Injector,
    Provider,
    inject,
    makeEnvironmentProviders,
    signal,
} from '@angular/core';

import {
    TILESMITH_TOAST_DEFAULTS,
    TilesmithToastConfig,
    TilesmithToastDefaults,
    TilesmithToastPosition,
    TilesmithToastRef,
    TilesmithToastType,
    DEFAULT_TOAST_DEFAULTS,
    DEFAULT_TOAST_ICONS,
    DEFAULT_TOAST_LABELS,
} from './toast.model';
import { ToastHostComponent } from './toast-host.component';

/** One toast as the host component renders it. */
export interface ToastRecord {
    readonly id: number;
    readonly config: Required<Pick<TilesmithToastConfig, 'message' | 'type' | 'dismissible'>> &
        TilesmithToastConfig & { icon: string };
    /** True once it is on its way out, so the host can play the exit transition before it goes. */
    readonly leaving: boolean;
}

/** How long the exit transition runs — keep in step with the stylesheet. */
const EXIT_MS = 160;

/** Shortest time a toast stays up once the pointer or the focus has left it. */
const MIN_LEFT_MS = 1000;

/**
 * Sets application-wide toast defaults, e.g. `provideTilesmithToasts({ position: 'top-right', max: 3 })`
 * in the application's `providers`. Optional: without it the built-in defaults apply.
 */
export function provideTilesmithToasts(defaults: TilesmithToastDefaults): EnvironmentProviders {
    return makeEnvironmentProviders([{ provide: TILESMITH_TOAST_DEFAULTS, useValue: defaults } as Provider]);
}

/**
 * Shows stacked, self-dismissing notifications: `toast.success('Invoice saved')`. They stack, so a
 * confirmation never wipes out an earlier error, and each one has its own timer.
 */
@Injectable({ providedIn: 'root' })
export class TilesmithToast {
    private readonly overlay = inject(Overlay);
    private readonly injector = inject(Injector);
    private readonly userDefaults = inject(TILESMITH_TOAST_DEFAULTS, { optional: true });

    private readonly defaults: Required<TilesmithToastDefaults> = {
        ...DEFAULT_TOAST_DEFAULTS,
        ...this.userDefaults,
        durations: { ...DEFAULT_TOAST_DEFAULTS.durations, ...this.userDefaults?.durations },
        labels: { ...DEFAULT_TOAST_LABELS, ...this.userDefaults?.labels },
    };

    private readonly records = signal<ToastRecord[]>([]);
    /** Read by the host component. */
    readonly toasts = this.records.asReadonly();
    readonly position: TilesmithToastPosition = this.defaults.position;
    readonly labels = this.defaults.labels;

    private overlayRef: OverlayRef | null = null;
    /**
     * Bumped every time an overlay is created. A pending removal only tears down its own generation,
     * so a leftover timer can never dispose the overlay a newer toast has since created.
     */
    private overlayGeneration = 0;
    private nextId = 0;
    private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
    /** Time each self-closing toast still has, and when its timer last started. */
    private readonly countdowns = new Map<number, { left: number; since: number }>();
    private paused = false;
    private readonly resolvers = new Map<number, () => void>();

    constructor() {
        // Root-provided, so this only runs on app teardown. Without it a pending auto-dismiss fires into
        // a disposed injector, the overlay leaks and `afterDismissed` never settles.
        inject(DestroyRef).onDestroy(() => {
            this.timers.forEach((timer) => clearTimeout(timer));
            this.timers.clear();
            this.countdowns.clear();
            this.resolvers.forEach((resolve) => resolve());
            this.resolvers.clear();
            this.records.set([]);
            this.teardownOverlay();
        });
    }

    success(message: string, config: Omit<TilesmithToastConfig, 'message' | 'type'> = {}): TilesmithToastRef {
        return this.show({ ...config, message, type: 'success' });
    }

    error(message: string, config: Omit<TilesmithToastConfig, 'message' | 'type'> = {}): TilesmithToastRef {
        return this.show({ ...config, message, type: 'error' });
    }

    warning(message: string, config: Omit<TilesmithToastConfig, 'message' | 'type'> = {}): TilesmithToastRef {
        return this.show({ ...config, message, type: 'warning' });
    }

    info(message: string, config: Omit<TilesmithToastConfig, 'message' | 'type'> = {}): TilesmithToastRef {
        return this.show({ ...config, message, type: 'info' });
    }

    /** The general form — the four helpers above are shorthands for it. */
    show(config: TilesmithToastConfig): TilesmithToastRef {
        this.ensureOverlay();

        const type: TilesmithToastType = config.type ?? 'info';
        const id = this.nextId++;
        const duration = config.duration ?? this.defaults.durations[type] ?? 0;

        const record: ToastRecord = {
            id,
            leaving: false,
            config: {
                ...config,
                type,
                dismissible: config.dismissible ?? this.defaults.dismissible,
                icon: config.icon ?? DEFAULT_TOAST_ICONS[type],
            },
        };

        this.records.update((current) => [...current, record]);

        // Past the cap the oldest goes, so a burst can't fill the screen. Done
        // synchronously: deferring it to a microtask let a batch fired in one
        // tick push the live count over the cap before any of them was culled.
        const live = this.records().filter((t) => !t.leaving);
        live.slice(0, Math.max(0, live.length - Math.max(1, this.defaults.max))).forEach((t) => this.dismiss(t.id));

        if (duration > 0) {
            this.countdowns.set(id, { left: duration, since: Date.now() });
            if (!this.paused) this.startTimer(id);
        }

        const afterDismissed = new Promise<void>((resolve) => this.resolvers.set(id, resolve));
        return { id, dismiss: () => this.dismiss(id), afterDismissed };
    }

    /** Closes one toast. Unknown or already-leaving ids are ignored. */
    dismiss(id: number): void {
        const existing = this.records().find((t) => t.id === id);
        if (!existing || existing.leaving) return;

        this.clearTimer(id);
        this.records.update((current) => current.map((t) => (t.id === id ? { ...t, leaving: true } : t)));

        // Let the exit transition finish before the element leaves the DOM.
        const generation = this.overlayGeneration;
        setTimeout(() => {
            this.records.update((current) => current.filter((t) => t.id !== id));
            this.resolvers.get(id)?.();
            this.resolvers.delete(id);
            if (this.records().length === 0 && generation === this.overlayGeneration) {
                this.teardownOverlay();
            }
        }, EXIT_MS);
    }

    /** Closes everything currently on screen. */
    dismissAll(): void {
        this.records().forEach((t) => this.dismiss(t.id));
    }

    /** Runs a toast's action, then closes it unless the action asked to stay. Ignored once the toast is on its way out. */
    runAction(record: ToastRecord): void {
        const current = this.records().find((t) => t.id === record.id);
        if (!current || current.leaving) return;

        record.config.action?.run();
        if (!record.config.action?.keepOpen) this.dismiss(record.id);
    }

    /** Holds every timer while the user points at a toast or has the focus in one. Called by the host component. */
    setPaused(paused: boolean): void {
        if (paused === this.paused) return;
        this.paused = paused;
        for (const [id, countdown] of this.countdowns) {
            if (paused) {
                clearTimeout(this.timers.get(id));
                countdown.left -= Date.now() - countdown.since;
            } else {
                this.startTimer(id);
            }
        }
    }

    private startTimer(id: number): void {
        const countdown = this.countdowns.get(id);
        if (!countdown) return;
        countdown.since = Date.now();
        this.timers.set(
            id,
            setTimeout(() => this.dismiss(id), Math.max(countdown.left, MIN_LEFT_MS))
        );
    }

    private clearTimer(id: number): void {
        this.countdowns.delete(id);
        const timer = this.timers.get(id);
        if (timer !== undefined) {
            clearTimeout(timer);
            this.timers.delete(id);
        }
    }

    private ensureOverlay(): void {
        if (this.overlayRef) return;

        // `hasBackdrop: false` and the host's own `pointer-events` handling keep
        // the page usable underneath — a notification must never block the work
        // it is reporting on.
        this.overlayRef = this.overlay.create({
            positionStrategy: this.overlay.position().global(),
            scrollStrategy: this.overlay.scrollStrategies.noop(),
            hasBackdrop: false,
            panelClass: 'ngx-tilesmith-toast-overlay',
        });
        this.overlayRef.attach(new ComponentPortal(ToastHostComponent, null, this.injector));
        this.overlayGeneration++;
    }

    private teardownOverlay(): void {
        this.overlayRef?.dispose();
        this.overlayRef = null;
        this.paused = false;
    }
}
