import { Component, signal } from '@angular/core';
import { TilesmithTransferBoxLabels, TilesmithTransferBoxComponent, TilesmithTransferItem } from 'ngx-tilesmith';

@Component({
    selector: 'app-transfer-box-demo',
    imports: [TilesmithTransferBoxComponent],
    templateUrl: './transfer-box-demo.component.html',
    styleUrl: './transfer-box-demo.component.scss',
})
export class TransferBoxDemoComponent {
    readonly sourceItems = signal<TilesmithTransferItem[]>([
        { id: 1, name: 'John Doe', role: 'Developer' },
        { id: 2, name: 'Jane Smith', role: 'Designer' },
        { id: 3, name: 'Bob Johnson', role: 'Manager' },
        { id: 4, name: 'Alice Brown', role: 'Analyst' },
        { id: 5, name: 'Charlie Wilson', role: 'Tester' },
        { id: 6, name: 'Diana Davis', role: 'Architect' },
        { id: 7, name: 'Edward Miller', role: 'DevOps' },
        { id: 8, name: 'Fiona Garcia', role: 'QA Lead' },
    ]);

    readonly targetItems = signal<TilesmithTransferItem[]>([{ id: 9, name: 'George Taylor', role: 'Product Owner' }]);

    readonly labels = signal<TilesmithTransferBoxLabels>({
        sourceLabel: 'Available Users',
        targetLabel: 'Selected Users',
        noAvailableItems: 'No users available',
        noSelectedItems: 'No users selected',
        searchPlaceholder: 'Search users…',
    });

    readonly lastEvent = signal<string>('—');

    onTransferChange(event: { sourceItems: TilesmithTransferItem[]; targetItems: TilesmithTransferItem[] }): void {
        this.sourceItems.set(event.sourceItems);
        this.targetItems.set(event.targetItems);
        this.lastEvent.set(`itemsChanged — ${event.targetItems.length} selected`);
    }
}
