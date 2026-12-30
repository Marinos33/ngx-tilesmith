import { Listbox, Option } from '@angular/aria/listbox';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ModelSignal, TemplateRef, WritableSignal, computed, input, linkedSignal, model, output, signal } from '@angular/core';
import { TilesmithButtonComponent } from '../button/button.component';
import { TilesmithEmptyStateComponent } from '../empty-state/empty-state.component';
import { TilesmithIconComponent } from '../icon/icon.component';
import { TilesmithTooltipDirective } from '../tooltip/tooltip.directive';
import { DRAG_START_DELAY } from '../../utils/drag';
import { TilesmithTransferBoxLabels, TilesmithTransferItem } from './transfer-box.model';
import { applyVisibleOrder, insertBeforeVisible, reorderVisible } from './transfer-drop';

/**
 * Two connected lists, with items moved between them by button, drag-and-drop or
 * double-click. Double-click is a mouse-only shortcut: keyboard users select, then use
 * the buttons of the rail between the lists. Each column header carries a live count.
 */
@Component({
    selector: 'ngx-tilesmith-transfer-box',
    imports: [
        DragDropModule,
        TilesmithEmptyStateComponent,
        Listbox,
        NgTemplateOutlet,
        Option,
        TilesmithButtonComponent,
        TilesmithIconComponent,
        TilesmithTooltipDirective,
    ],
    templateUrl: './transfer-box.component.html',
    styleUrl: './transfer-box.component.scss',
    host: { '[class.tb-disabled]': 'disabled()' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TilesmithTransferBoxComponent {
    // Data (two-way models)
    readonly sourceItems = model<TilesmithTransferItem[]>([]);
    readonly targetItems = model<TilesmithTransferItem[]>([]);

    // Configuration
    readonly title = input<string>();
    readonly labels = input<TilesmithTransferBoxLabels>({});
    /** Height of each list, as any CSS length. By default 280px, and 200px once the lists are stacked. */
    readonly height = input<string>('');
    /** Shows the up and down buttons of the target list. Dragging within a list depends on `enableDragAndDrop` only. */
    readonly enableReordering = input<boolean>(false);
    readonly enableDragAndDrop = input<boolean>(true);
    readonly enableSearch = input<boolean>(false);
    readonly showAddAll = input<boolean>(true);
    readonly showRemoveAll = input<boolean>(true);
    readonly showMoveButtons = input<boolean>(true);
    readonly multiSelect = input<boolean>(true);
    readonly disabled = input<boolean>(false);

    // Custom templates
    readonly itemTemplate = input<TemplateRef<unknown> | null>(null);
    readonly headerTemplate = input<TemplateRef<unknown> | null>(null);

    // Outputs
    readonly itemsChanged = output<{
        sourceItems: TilesmithTransferItem[];
        targetItems: TilesmithTransferItem[];
    }>();

    private static instanceCounter = 0;
    private readonly instanceId = ++TilesmithTransferBoxComponent.instanceCounter;
    readonly sourceListId = `ngx-tilesmith-transfer-source-${this.instanceId}`;
    readonly targetListId = `ngx-tilesmith-transfer-target-${this.instanceId}`;

    protected readonly dragStartDelay = DRAG_START_DELAY;

    // State
    /** An item that leaves a list, by any route, leaves its selection too. Matched by id: the caller may replace the objects. */
    readonly sourceSelected = linkedSignal<TilesmithTransferItem[], TilesmithTransferItem[]>({
        source: this.sourceItems,
        computation: (items, previous) => this.stillSelected(items, previous?.value),
    });
    readonly targetSelected = linkedSignal<TilesmithTransferItem[], TilesmithTransferItem[]>({
        source: this.targetItems,
        computation: (items, previous) => this.stillSelected(items, previous?.value),
    });
    readonly sourceSearchTerm = signal<string>('');
    readonly targetSearchTerm = signal<string>('');

    readonly sourceLabel = computed(() => this.labels().sourceLabel ?? 'Available Items');
    readonly targetLabel = computed(() => this.labels().targetLabel ?? 'Selected Items');
    readonly addAllLabel = computed(() => this.labels().addAllLabel ?? 'Add All');
    readonly removeAllLabel = computed(() => this.labels().removeAllLabel ?? 'Remove All');
    readonly addSelectedLabel = computed(() => this.labels().addSelectedLabel ?? 'Add Selected');
    readonly removeSelectedLabel = computed(() => this.labels().removeSelectedLabel ?? 'Remove Selected');
    readonly moveUpLabel = computed(() => this.labels().moveUpLabel ?? 'Move Up');
    readonly moveDownLabel = computed(() => this.labels().moveDownLabel ?? 'Move Down');
    readonly noAvailableItems = computed(() => this.labels().noAvailableItems ?? 'No available items');
    readonly noSelectedItems = computed(() => this.labels().noSelectedItems ?? 'No selected items');
    readonly searchPlaceholder = computed(() => this.labels().searchPlaceholder ?? 'Search…');
    readonly clearSearchLabel = computed(() => this.labels().clearSearchLabel ?? 'Clear search');

    readonly filteredSourceItems = computed(() => this.filter(this.sourceItems(), this.sourceSearchTerm()));
    readonly filteredTargetItems = computed(() => this.filter(this.targetItems(), this.targetSearchTerm()));

    /** The part of each selection its list can show; items a search hides stay selected. */
    readonly sourceListed = computed(() => this.listed(this.sourceSelected(), this.filteredSourceItems()));
    readonly targetListed = computed(() => this.listed(this.targetSelected(), this.filteredTargetItems()));

    /** Item count beside each column label. A selection is counted out of the whole list: a search hides part of it, not its effect. */
    readonly sourceCountLabel = computed(() =>
        this.countLabel(this.sourceSelected().length, this.sourceItems().length, this.filteredSourceItems().length),
    );
    readonly targetCountLabel = computed(() =>
        this.countLabel(this.targetSelected().length, this.targetItems().length, this.filteredTargetItems().length),
    );

    /** The transfer rail between the columns disappears when it would be empty. */
    readonly showRail = computed(() => this.showMoveButtons() || this.showAddAll() || this.showRemoveAll());

    readonly canAddSelected = computed(() => !this.disabled() && this.sourceSelected().length > 0);
    readonly canRemoveSelected = computed(() => !this.disabled() && this.targetSelected().length > 0);
    readonly canAddAll = computed(() => !this.disabled() && this.filteredSourceItems().some((item) => !item.disabled));
    readonly canRemoveAll = computed(() => !this.disabled() && this.filteredTargetItems().some((item) => !item.disabled));

    private stillSelected(items: TilesmithTransferItem[], selected: TilesmithTransferItem[] = []): TilesmithTransferItem[] {
        const ids = new Set(selected.map((item) => item.id));
        return items.filter((item) => ids.has(item.id));
    }

    private listed(selected: TilesmithTransferItem[], view: TilesmithTransferItem[]): TilesmithTransferItem[] {
        const visible = new Set(view);
        return selected.filter((item) => visible.has(item));
    }

    onListChange(values: TilesmithTransferItem[], selection: WritableSignal<TilesmithTransferItem[]>, listed: TilesmithTransferItem[]): void {
        const hidden = this.multiSelect() ? selection().filter((item) => !listed.includes(item)) : [];
        selection.set([...hidden, ...values]);
    }

    private countLabel(selected: number, total: number, shown: number): string {
        const labels = this.labels();
        if (selected > 0) {
            return (labels.selectedCountLabel ?? '{selected} of {total} selected')
                .replace('{selected}', String(selected))
                .replace('{total}', String(total));
        }
        const template = shown === 1 ? (labels.itemCountLabel ?? '{count} item') : (labels.itemsCountLabel ?? '{count} items');
        return template.replace('{count}', String(shown));
    }

    private filter(items: TilesmithTransferItem[], term: string): TilesmithTransferItem[] {
        const lower = term.trim().toLowerCase();
        if (!this.enableSearch() || !lower) return items;
        return items.filter((item) => item.name.toLowerCase().includes(lower));
    }

    // Transfer methods
    addSelected(): void {
        if (this.disabled()) return;
        this.move(this.sourceSelected(), this.sourceItems, this.targetItems);
        this.sourceSelected.set([]);
    }

    removeSelected(): void {
        if (this.disabled()) return;
        this.move(this.targetSelected(), this.targetItems, this.sourceItems);
        this.targetSelected.set([]);
    }

    addAllItems(): void {
        if (this.disabled() || !this.showAddAll()) return;
        this.move(
            this.filteredSourceItems().filter((item) => !item.disabled),
            this.sourceItems,
            this.targetItems,
        );
        this.sourceSelected.set([]);
    }

    removeAllItems(): void {
        if (this.disabled() || !this.showRemoveAll()) return;
        this.move(
            this.filteredTargetItems().filter((item) => !item.disabled),
            this.targetItems,
            this.sourceItems,
        );
        this.targetSelected.set([]);
    }

    /** Double-click on an item transfers it immediately, selected or not. */
    transferItem(item: TilesmithTransferItem, from: 'source' | 'target'): void {
        if (this.disabled() || item.disabled) return;
        if (from === 'source') {
            this.move([item], this.sourceItems, this.targetItems);
        } else {
            this.move([item], this.targetItems, this.sourceItems);
        }
    }

    private move(items: TilesmithTransferItem[], from: ModelSignal<TilesmithTransferItem[]>, to: ModelSignal<TilesmithTransferItem[]>): void {
        const present = new Set(from());
        const moving = new Set(items.filter((item) => !item.disabled && present.has(item)));
        if (moving.size === 0) return;
        from.set(from().filter((item) => !moving.has(item)));
        to.set([...to(), ...moving]);
        this.emitChange();
    }

    moveSelectedUp(): void {
        this.reorderSelected(-1);
    }

    moveSelectedDown(): void {
        this.reorderSelected(1);
    }

    private reorderSelected(direction: -1 | 1): void {
        if (this.disabled() || !this.enableReordering() || this.targetSelected().length === 0) return;

        // Moves count visible items only: swapping with one the search hides would look like nothing happened.
        const view = this.filteredTargetItems();
        const items = [...view];
        const indices = this.targetSelected()
            .map((item) => items.findIndex((candidate) => candidate.id === item.id))
            .filter((index) => index >= 0)
            .sort((a, b) => (direction < 0 ? a - b : b - a));

        const blocked = direction < 0 ? indices[0] === 0 : indices[0] === items.length - 1;
        if (indices.length === 0 || blocked) return;

        for (const index of indices) {
            const swapWith = index + direction;
            [items[index], items[swapWith]] = [items[swapWith], items[index]];
        }

        this.targetItems.set(applyVisibleOrder(this.targetItems(), view, items));
        this.emitChange();
    }

    onDrop(event: CdkDragDrop<TilesmithTransferItem[]>): void {
        if (this.disabled() || !this.enableDragAndDrop()) return;

        // `event.*.data` is the filtered view: the models are rebuilt from the full lists.
        const fromSource = event.previousContainer.id === this.sourceListId;
        const from = fromSource ? this.sourceItems : this.targetItems;

        if (event.previousContainer === event.container) {
            if (event.previousIndex === event.currentIndex) return;
            from.set(reorderVisible(from(), event.container.data, event.previousIndex, event.currentIndex));
        } else {
            const to = fromSource ? this.targetItems : this.sourceItems;
            const item = event.previousContainer.data[event.previousIndex];
            from.set(from().filter((candidate) => candidate !== item));
            to.set(insertBeforeVisible(to(), event.container.data, item, event.currentIndex));
        }

        this.emitChange();
    }

    private emitChange(): void {
        this.itemsChanged.emit({
            sourceItems: this.sourceItems(),
            targetItems: this.targetItems(),
        });
    }

    trackByFn(_index: number, item: TilesmithTransferItem): string | number {
        return item.id;
    }

    onSourceSearch(event: Event): void {
        if (event.target instanceof HTMLInputElement) this.sourceSearchTerm.set(event.target.value);
    }

    onTargetSearch(event: Event): void {
        if (event.target instanceof HTMLInputElement) this.targetSearchTerm.set(event.target.value);
    }

    clearSourceSearch(): void {
        this.sourceSearchTerm.set('');
    }

    clearTargetSearch(): void {
        this.targetSearchTerm.set('');
    }
}
