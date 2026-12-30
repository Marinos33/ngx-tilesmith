import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TilesmithTransferItem } from './transfer-box.model';
import { TilesmithTransferBoxComponent } from './transfer-box.component';

function makeItems(count: number, prefix = 'item'): TilesmithTransferItem[] {
    return Array.from({ length: count }, (_, i) => ({ id: i + 1, name: `${prefix}-${i + 1}` }));
}

@Component({
    selector: 'ngx-tilesmith-header-template-host',
    imports: [TilesmithTransferBoxComponent],
    template: `<ng-template #head><b class="custom-header">Head</b></ng-template><ngx-tilesmith-transfer-box [headerTemplate]="head" />`,
})
class HeaderTemplateHostComponent {}

describe('TilesmithTransferBoxComponent', () => {
    let fixture: ComponentFixture<TilesmithTransferBoxComponent>;
    let component: TilesmithTransferBoxComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TilesmithTransferBoxComponent],
        }).compileComponents();

        fixture = TestBed.createComponent(TilesmithTransferBoxComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('sourceItems', makeItems(3));
        fixture.componentRef.setInput('targetItems', []);
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('addSelected', () => {
        it('moves selected source items to target', () => {
            const [first, second] = component.sourceItems();
            component.sourceSelected.set([first, second]);
            component.addSelected();

            expect(component.targetItems()).toContain(first);
            expect(component.targetItems()).toContain(second);
            expect(component.sourceItems()).not.toContain(first);
            expect(component.sourceItems()).not.toContain(second);
        });

        it('clears sourceSelected after moving', () => {
            component.sourceSelected.set([component.sourceItems()[0]]);
            component.addSelected();
            expect(component.sourceSelected()).toHaveSize(0);
        });

        it('does nothing when disabled', () => {
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            const [first] = component.sourceItems();
            component.sourceSelected.set([first]);
            component.addSelected();
            expect(component.sourceItems()).toContain(first);
        });

        it('does not move disabled items', () => {
            const disabledItem: TilesmithTransferItem = { id: 99, name: 'locked', disabled: true };
            fixture.componentRef.setInput('sourceItems', [disabledItem]);
            fixture.detectChanges();
            component.sourceSelected.set([disabledItem]);
            component.addSelected();
            expect(component.targetItems()).not.toContain(disabledItem);
        });
    });

    describe('removeSelected', () => {
        it('moves selected target items back to source', () => {
            const items = makeItems(2, 'target');
            fixture.componentRef.setInput('targetItems', items);
            fixture.detectChanges();
            component.targetSelected.set([items[0]]);
            component.removeSelected();

            expect(component.sourceItems()).toContain(items[0]);
            expect(component.targetItems()).not.toContain(items[0]);
        });
    });

    describe('addAllItems', () => {
        it('moves all enabled source items to target', () => {
            const locked: TilesmithTransferItem = { id: 99, name: 'locked', disabled: true };
            fixture.componentRef.setInput('sourceItems', [...makeItems(2), locked]);
            fixture.detectChanges();

            component.addAllItems();

            expect(component.targetItems().length).toBe(2);
            expect(component.sourceItems()).toContain(locked);
        });

        it('does nothing when disabled', () => {
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            const originalCount = component.sourceItems().length;
            component.addAllItems();
            expect(component.sourceItems().length).toBe(originalCount);
        });
    });

    describe('removeAllItems', () => {
        it('moves all enabled target items to source', () => {
            const items = makeItems(2, 'target');
            fixture.componentRef.setInput('targetItems', items);
            fixture.detectChanges();

            component.removeAllItems();

            expect(component.targetItems()).toHaveSize(0);
            expect(component.sourceItems()).toContain(items[0]);
            expect(component.sourceItems()).toContain(items[1]);
        });
    });

    describe('transferItem (double-click)', () => {
        it('moves a source item to target regardless of selection', () => {
            const [first] = component.sourceItems();
            component.transferItem(first, 'source');

            expect(component.targetItems()).toContain(first);
            expect(component.sourceItems()).not.toContain(first);
        });

        it('moves a target item back to source', () => {
            const items = makeItems(2, 'target');
            fixture.componentRef.setInput('targetItems', items);
            fixture.detectChanges();

            component.transferItem(items[0], 'target');

            expect(component.sourceItems()).toContain(items[0]);
            expect(component.targetItems()).not.toContain(items[0]);
        });

        it('does nothing for a disabled item', () => {
            const disabledItem: TilesmithTransferItem = { id: 99, name: 'locked', disabled: true };
            fixture.componentRef.setInput('sourceItems', [disabledItem]);
            fixture.detectChanges();

            component.transferItem(disabledItem, 'source');

            expect(component.sourceItems()).toContain(disabledItem);
            expect(component.targetItems()).not.toContain(disabledItem);
        });

        it('does nothing when disabled', () => {
            fixture.componentRef.setInput('disabled', true);
            fixture.detectChanges();
            const [first] = component.sourceItems();
            component.transferItem(first, 'source');
            expect(component.sourceItems()).toContain(first);
        });
    });

    describe('moveSelectedUp / moveSelectedDown', () => {
        beforeEach(() => {
            fixture.componentRef.setInput('enableReordering', true);
            fixture.componentRef.setInput('targetItems', makeItems(3, 't'));
            fixture.detectChanges();
        });

        it('moves selected item up one position', () => {
            const items = component.targetItems();
            component.targetSelected.set([items[1]]);
            component.moveSelectedUp();
            expect(component.targetItems()[0]).toBe(items[1]);
        });

        it('does not move the first item further up', () => {
            const [first] = component.targetItems();
            component.targetSelected.set([first]);
            component.moveSelectedUp();
            expect(component.targetItems()[0]).toBe(first);
        });

        it('moves selected item down one position', () => {
            const items = component.targetItems();
            component.targetSelected.set([items[1]]);
            component.moveSelectedDown();
            expect(component.targetItems()[2]).toBe(items[1]);
        });

        it('does not move the last item further down', () => {
            const items = component.targetItems();
            const last = items[items.length - 1];
            component.targetSelected.set([last]);
            component.moveSelectedDown();
            expect(component.targetItems()[items.length - 1]).toBe(last);
        });
    });

    describe('search filtering', () => {
        beforeEach(() => {
            fixture.componentRef.setInput('enableSearch', true);
            fixture.componentRef.setInput('sourceItems', [
                { id: 1, name: 'apple' },
                { id: 2, name: 'banana' },
                { id: 3, name: 'apricot' },
            ]);
            fixture.detectChanges();
        });

        it('filteredSourceItems respects sourceSearchTerm', () => {
            component.sourceSearchTerm.set('ap');
            const filtered = component.filteredSourceItems();
            expect(filtered.length).toBe(2);
            expect(filtered.every((i) => i.name.includes('ap'))).toBeTrue();
        });

        it('returns all items when searchTerm is empty', () => {
            component.sourceSearchTerm.set('');
            expect(component.filteredSourceItems().length).toBe(3);
        });

        it('onSourceSearch updates sourceSearchTerm from input event', () => {
            const input = document.createElement('input');
            input.value = 'bana';
            component.onSourceSearch({ target: input } as unknown as Event);
            expect(component.sourceSearchTerm()).toBe('bana');
        });

        it('clearSourceSearch resets the term', () => {
            component.sourceSearchTerm.set('ap');
            component.clearSourceSearch();
            expect(component.sourceSearchTerm()).toBe('');
        });

        it('filteredTargetItems respects targetSearchTerm', () => {
            fixture.componentRef.setInput('targetItems', [
                { id: 4, name: 'cherry' },
                { id: 5, name: 'coconut' },
            ]);
            fixture.detectChanges();
            component.targetSearchTerm.set('coco');
            const filtered = component.filteredTargetItems();
            expect(filtered.length).toBe(1);
            expect(filtered[0].name).toBe('coconut');
        });

        it('onTargetSearch updates targetSearchTerm from input event', () => {
            const input = document.createElement('input');
            input.value = 'cherry';
            component.onTargetSearch({ target: input } as unknown as Event);
            expect(component.targetSearchTerm()).toBe('cherry');
        });

        it('clearTargetSearch resets the term', () => {
            component.targetSearchTerm.set('cherry');
            component.clearTargetSearch();
            expect(component.targetSearchTerm()).toBe('');
        });

        it('returns all target items when targetSearchTerm is empty', () => {
            fixture.componentRef.setInput('targetItems', [
                { id: 4, name: 'cherry' },
                { id: 5, name: 'coconut' },
            ]);
            fixture.detectChanges();
            component.targetSearchTerm.set('');
            expect(component.filteredTargetItems().length).toBe(2);
        });
    });

    describe('onDrop', () => {
        it('reorders within the same list', () => {
            const [first, second] = component.sourceItems();
            const data = [...component.sourceItems()];
            // A real CDK drop passes the identical container object as both
            // `previousContainer` and `container` for a same-list reorder —
            // onDrop tells the two cases apart by reference equality.
            const container = { id: component.sourceListId, data };
            const event = {
                previousContainer: container,
                container,
                previousIndex: 0,
                currentIndex: 2,
            } as unknown as CdkDragDrop<TilesmithTransferItem[]>;

            component.onDrop(event);

            expect(component.sourceItems()[2]).toBe(first);
            expect(component.sourceItems()[0]).toBe(second);
        });

        it('transfers an item across containers', () => {
            const sourceData = [...component.sourceItems()];
            const targetData: TilesmithTransferItem[] = [];
            const moved = sourceData[0];
            const event = {
                previousContainer: { id: component.sourceListId, data: sourceData },
                container: { id: component.targetListId, data: targetData },
                previousIndex: 0,
                currentIndex: 0,
            } as unknown as CdkDragDrop<TilesmithTransferItem[]>;

            component.onDrop(event);

            expect(component.targetItems()).toContain(moved);
            expect(component.sourceItems()).not.toContain(moved);
        });

        it('does nothing when drag and drop is disabled', () => {
            fixture.componentRef.setInput('enableDragAndDrop', false);
            fixture.detectChanges();
            const sourceData = [...component.sourceItems()];
            const event = {
                previousContainer: { id: component.sourceListId, data: sourceData },
                container: { id: component.targetListId, data: [] },
                previousIndex: 0,
                currentIndex: 0,
            } as unknown as CdkDragDrop<TilesmithTransferItem[]>;

            component.onDrop(event);

            expect(component.sourceItems().length).toBe(3);
        });

        describe('while a search filters the list', () => {
            const ant: TilesmithTransferItem = { id: 1, name: 'ant' };
            const bee: TilesmithTransferItem = { id: 2, name: 'bee' };
            const asp: TilesmithTransferItem = { id: 3, name: 'asp' };

            beforeEach(() => {
                fixture.componentRef.setInput('enableSearch', true);
                fixture.componentRef.setInput('sourceItems', [ant, bee, asp]);
                fixture.detectChanges();
                component.sourceSearchTerm.set('a');
            });

            it('keeps the hidden items when a visible one is dragged to the other list', () => {
                component.onDrop({
                    previousContainer: { id: component.sourceListId, data: component.filteredSourceItems() },
                    container: { id: component.targetListId, data: component.filteredTargetItems() },
                    previousIndex: 1,
                    currentIndex: 0,
                } as unknown as CdkDragDrop<TilesmithTransferItem[]>);

                expect(component.sourceItems()).toEqual([ant, bee]);
                expect(component.targetItems()).toEqual([asp]);
            });

            it('keeps the hidden items in place when the visible ones are reordered', () => {
                const container = { id: component.sourceListId, data: component.filteredSourceItems() };
                component.onDrop({
                    previousContainer: container,
                    container,
                    previousIndex: 0,
                    currentIndex: 1,
                } as unknown as CdkDragDrop<TilesmithTransferItem[]>);

                expect(component.sourceItems()).toEqual([asp, bee, ant]);
            });
        });
    });

    describe('itemsChanged output', () => {
        it('emits after addSelected', () => {
            let emitted: { sourceItems: TilesmithTransferItem[]; targetItems: TilesmithTransferItem[] } | undefined;
            component.itemsChanged.subscribe((v) => (emitted = v));
            component.sourceSelected.set([component.sourceItems()[0]]);
            component.addSelected();
            expect(emitted).toBeDefined();
        });

        it('emits after transferItem', () => {
            let emitted: { sourceItems: TilesmithTransferItem[]; targetItems: TilesmithTransferItem[] } | undefined;
            component.itemsChanged.subscribe((v) => (emitted = v));
            component.transferItem(component.sourceItems()[0], 'source');
            expect(emitted).toBeDefined();
        });

        it('emits after removeSelected, addAllItems, removeAllItems, reorder and onDrop', () => {
            let count = 0;
            component.itemsChanged.subscribe(() => count++);

            fixture.componentRef.setInput('targetItems', makeItems(2, 't'));
            fixture.detectChanges();

            component.targetSelected.set([component.targetItems()[0]]);
            component.removeSelected();
            expect(count).toBe(1);

            component.addAllItems();
            expect(count).toBe(2);

            component.removeAllItems();
            expect(count).toBe(3);

            fixture.componentRef.setInput('enableReordering', true);
            fixture.componentRef.setInput('targetItems', makeItems(2, 't'));
            fixture.detectChanges();
            component.targetSelected.set([component.targetItems()[1]]);
            component.moveSelectedUp();
            expect(count).toBe(4);

            const data = [...component.sourceItems()];
            const container = { id: component.sourceListId, data };
            component.onDrop({
                previousContainer: container,
                container,
                previousIndex: 0,
                currentIndex: 1,
            } as unknown as CdkDragDrop<TilesmithTransferItem[]>);
            expect(count).toBe(5);
        });
    });

    describe('count labels', () => {
        it('counts in English by default', () => {
            expect(component.sourceCountLabel()).toBe('3 items');
            expect(component.targetCountLabel()).toBe('0 items');

            component.sourceSelected.set([component.sourceItems()[0]]);

            expect(component.sourceCountLabel()).toBe('1 of 3 selected');
        });

        it('uses the label templates when provided', () => {
            fixture.componentRef.setInput('labels', {
                itemCountLabel: '{count} élément',
                itemsCountLabel: '{count} éléments',
                selectedCountLabel: '{selected} sur {total} sélectionnés',
                clearSearchLabel: 'Effacer la recherche',
            });
            fixture.componentRef.setInput('targetItems', makeItems(1, 'sel'));

            expect(component.sourceCountLabel()).toBe('3 éléments');
            expect(component.targetCountLabel()).toBe('1 élément');

            component.sourceSelected.set([component.sourceItems()[0], component.sourceItems()[1]]);

            expect(component.sourceCountLabel()).toBe('2 sur 3 sélectionnés');
            expect(component.clearSearchLabel()).toBe('Effacer la recherche');
        });
    });
});

describe('TilesmithTransferBoxComponent stale state', () => {
    let fixture: ComponentFixture<TilesmithTransferBoxComponent>;
    let component: TilesmithTransferBoxComponent;

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [TilesmithTransferBoxComponent] });
        fixture = TestBed.createComponent(TilesmithTransferBoxComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('sourceItems', makeItems(3));
        fixture.detectChanges();
    });

    it('drops a moved item from the selection, however it was moved', () => {
        const [first, second] = component.sourceItems();
        component.sourceSelected.set([first, second]);
        component.transferItem(first, 'source');

        expect(component.sourceSelected()).toEqual([second]);
        expect(component.sourceCountLabel()).toBe('1 of 2 selected');
    });

    it('keeps the selection by id when the caller replaces the item objects', () => {
        component.sourceSelected.set([component.sourceItems()[1]]);
        fixture.componentRef.setInput('sourceItems', makeItems(3));

        expect(component.sourceSelected()).toEqual([component.sourceItems()[1]]);
    });

    it('moves an item past the previous visible one while a search hides others', () => {
        const items = ['apple', 'hidden', 'apricot'].map((name, id) => ({ id, name }));
        fixture.componentRef.setInput('targetItems', items);
        fixture.componentRef.setInput('enableReordering', true);
        fixture.componentRef.setInput('enableSearch', true);
        component.targetSearchTerm.set('ap');
        component.targetSelected.set([items[2]]);
        component.moveSelectedUp();

        expect(component.targetItems().map((i) => i.name)).toEqual(['apricot', 'hidden', 'apple']);
    });

    it('disables the options with the box, for the keyboard as well as the mouse', async () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const options = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[role=option]'));
        expect(options.map((o) => o.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true']);
    });

    async function click(element: HTMLElement): Promise<void> {
        for (const type of ['pointerdown', 'pointerup']) element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true }));
        element.click();
        await fixture.whenStable();
    }

    const options = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('[role=option]'));

    it('ticks an option with a click and keeps the ones a search hides', async () => {
        fixture.componentRef.setInput('enableSearch', true);
        const [first, second] = component.sourceItems();
        await click(options()[0]);
        expect(component.sourceSelected()).toEqual([first]);

        component.sourceSearchTerm.set(second.name);
        await fixture.whenStable();
        await click(options()[0]);

        expect(component.sourceSelected()).toEqual([first, second]);
    });

    it('holds one item at a time when multiSelect is off', async () => {
        fixture.componentRef.setInput('multiSelect', false);
        await fixture.whenStable();
        await click(options()[0]);
        await click(options()[2]);

        expect(component.sourceSelected()).toEqual([component.sourceItems()[2]]);
    });

    it('renders a header template without needing a title too', () => {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [HeaderTemplateHostComponent] });
        const host = TestBed.createComponent(HeaderTemplateHostComponent);
        host.detectChanges();

        expect(host.nativeElement.querySelector('.custom-header')).not.toBeNull();
    });
});

describe('TilesmithTransferBoxComponent counts and events', () => {
    it('counts a selection out of the whole list, and reports only real moves', () => {
        const fixture = TestBed.createComponent(TilesmithTransferBoxComponent);
        const component = fixture.componentInstance;
        fixture.componentRef.setInput('sourceItems', makeItems(3));
        fixture.componentRef.setInput('enableSearch', true);
        fixture.detectChanges();
        let emitted = 0;
        component.itemsChanged.subscribe(() => emitted++);

        component.sourceSelected.set(component.sourceItems());
        component.sourceSearchTerm.set('item-3 ');
        expect(component.filteredSourceItems().length).toBe(1);
        expect(component.sourceCountLabel()).toBe('3 of 3 selected');

        fixture.componentRef.setInput('sourceItems', [{ id: 9, name: 'item-3', disabled: true }]);
        fixture.detectChanges();
        expect(component.canAddAll()).toBeFalse();
        component.addAllItems();
        expect(emitted).toBe(0);

        const list = { id: component.sourceListId, data: component.sourceItems() };
        component.onDrop({ previousContainer: list, container: list, previousIndex: 0, currentIndex: 0 } as unknown as CdkDragDrop<TilesmithTransferItem[]>);
        expect(emitted).toBe(0);
    });
});
