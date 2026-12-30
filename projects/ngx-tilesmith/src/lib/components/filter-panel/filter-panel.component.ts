import { CdkTrapFocus } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    contentChildren,
    effect,
    input,
    isDevMode,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { PANEL_POSITIONS } from '../../utils/list-panel';
import { TilesmithButtonComponent } from '../button/button.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithMultiSelectComponent } from '../multi-select/multi-select.component';
import { TilesmithFilterDefDirective, TilesmithFilterFieldContext } from './filter-def.directive';
import { TilesmithFilterPanelLabels, TilesmithFilterValues, DEFAULT_FILTER_PANEL_LABELS } from './filter-panel.model';

interface FilterChip {
    key: string;
    id: string | number;
    label: string;
    /** Label of the filter the value belongs to, for the accessible name. */
    filterLabel: string;
}

/**
 * A "Filters" button, a panel to pick filters and values, and a chip per active value. The page declares
 * the filters (`<ngx-tilesmith-filter-def>`) and owns the active values. The panel edits a copy that Apply
 * emits and Cancel drops. Which filters show is not persisted: each mount starts on the `main` ones.
 */
@Component({
    selector: 'ngx-tilesmith-filter-panel',
    imports: [
        CdkConnectedOverlay,
        CdkOverlayOrigin,
        CdkTrapFocus,
        NgTemplateOutlet,
        TilesmithButtonComponent,
        TilesmithIconComponent,
        TilesmithMultiSelectComponent,
    ],
    templateUrl: './filter-panel.component.html',
    styleUrl: './filter-panel.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithFilterPanelComponent {
    protected readonly positions = PANEL_POSITIONS;

    /** Active filters — the page's source of truth. */
    readonly values = input.required<TilesmithFilterValues>();
    readonly labels = input<Partial<TilesmithFilterPanelLabels>>({});

    /** Emitted on Apply and when a chip is removed. */
    readonly applied = output<TilesmithFilterValues>();

    private readonly allDefs = contentChildren(TilesmithFilterDefDirective, { descendants: true });
    private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
    private readonly applyButton = viewChild('applyButton', { read: ElementRef<HTMLButtonElement> });

    /** Definitions without duplicated keys (first wins). */
    readonly defs = computed(() => {
        const seen = new Set<string>();
        return this.allDefs().filter((def) => !seen.has(def.key()) && !!seen.add(def.key()));
    });

    readonly mergedLabels = computed(() => ({ ...DEFAULT_FILTER_PANEL_LABELS, ...this.labels() }));

    readonly isOpen = signal(false);
    readonly draft = signal<TilesmithFilterValues>({});
    readonly closeRefused = signal(false);

    /** Keys the user chose to show; `null` = the `main` defaults. Never persisted. */
    private readonly shownKeys = signal<string[] | null>(null);
    readonly draftShownKeys = signal<string[]>([]);
    /** What `draftShownKeys` held when the panel opened. */
    private openedShownKeys: string[] = [];

    private readonly mainKeys = computed(() => this.defs().filter((def) => def.main()).map((def) => def.key()));

    readonly draftDefs = computed(() => this.defs().filter((def) => this.draftShownKeys().includes(def.key())));

    readonly chips = computed<FilterChip[]>(() =>
        this.defs().flatMap((def) =>
            (this.values()[def.key()] ?? []).map((id) => ({
                key: def.key(),
                id,
                label: def.options().find((option) => option.id === id)?.name ?? String(id),
                filterLabel: def.label(),
            })),
        ),
    );

    readonly activeCount = computed(() => this.defs().filter((def) => (this.values()[def.key()] ?? []).length > 0).length);

    constructor() {
        effect(() => {
            if (!isDevMode()) return;
            const keys = this.allDefs().map((def) => def.key());
            keys.filter((key, i) => keys.indexOf(key) !== i).forEach((key) => console.error(`ngx-tilesmith-filter-panel: duplicate filter key "${key}"`));
        });
    }

    open(): void {
        this.draft.set({ ...this.values() });
        // A filter that already has a value must stay visible, or it could be neither seen nor edited.
        const active = this.defs().filter((def) => (this.values()[def.key()] ?? []).length > 0).map((def) => def.key());
        this.draftShownKeys.set([...new Set([...(this.shownKeys() ?? this.mainKeys()), ...active])]);
        this.openedShownKeys = this.draftShownKeys();
        this.closeRefused.set(false);
        this.isOpen.set(true);
    }

    cancel(): void {
        this.isOpen.set(false);
    }

    /** Neither a stray click nor Escape may lose changes: with some pending, the panel stays open and says so. */
    onBackdropClick(): void {
        if (!this.hasChanges()) return this.cancel();
        this.closeRefused.set(true);
        this.applyButton()?.nativeElement.focus();
    }

    private hasChanges(): boolean {
        const shown = this.draftShownKeys();
        const shownChanged = shown.length !== this.openedShownKeys.length || shown.some((key) => !this.openedShownKeys.includes(key));
        return shownChanged || this.defs().some((def) => {
            const before = this.values()[def.key()] ?? [];
            const after = this.draft()[def.key()] ?? [];
            return before.length !== after.length || before.some((id) => !after.includes(id));
        });
    }

    onOverlayKeydown(event: KeyboardEvent): void {
        if (event.key === 'Escape') this.onBackdropClick();
    }

    apply(): void {
        this.shownKeys.set(this.draftShownKeys());
        this.applied.emit(this.draft());
        this.isOpen.set(false);
    }

    /** Back to no constraint and the `main` filters, in the draft only. */
    reset(): void {
        const cleared: TilesmithFilterValues = { ...this.draft() };
        this.defs().forEach((def) => (cleared[def.key()] = []));
        this.draft.set(cleared);
        this.draftShownKeys.set(this.mainKeys());
    }

    toggleShown(key: string, shown: boolean): void {
        // Hook first: if it throws, the shown keys and the draft stay in step.
        if (!shown) this.change(key, []);
        this.draftShownKeys.update((keys) => (shown ? [...keys, key] : keys.filter((k) => k !== key)));
    }

    change(key: string, value: (string | number)[]): void {
        this.draft.set(this.merge(this.draft(), key, value));
    }

    /** Removing a chip goes through the dependency hook too, so the emitted state stays consistent. */
    removeChip(chip: FilterChip): void {
        const remaining = this.values()[chip.key].filter((id) => id !== chip.id);
        this.applied.emit(this.merge(this.values(), chip.key, remaining));
        // The clicked chip is destroyed; without this, keyboard focus falls back to <body>.
        this.trigger()?.nativeElement.focus();
    }

    isShown(key: string): boolean {
        return this.draftShownKeys().includes(key);
    }

    fieldContext(key: string): TilesmithFilterFieldContext {
        return { $implicit: this.draft()[key] ?? [], setValue: (value) => this.change(key, value) };
    }

    /** Sets one key, then merges the key's `onChange` patch (undefined entries ignored). Never cascades. */
    private merge(base: TilesmithFilterValues, key: string, value: (string | number)[]): TilesmithFilterValues {
        // Every declared key is present, so a hook never meets `undefined` for a filter it knows.
        const empty = Object.fromEntries(this.defs().map((def) => [def.key(), []]));
        const values = { ...empty, ...base, [key]: value };
        const patch = this.defs().find((def) => def.key() === key)?.onChange()?.({ key, value, values });
        if (!patch) return values;
        const defined = Object.entries(patch).filter(([, v]) => v !== undefined);
        return { ...values, ...(Object.fromEntries(defined) as TilesmithFilterValues) };
    }
}
