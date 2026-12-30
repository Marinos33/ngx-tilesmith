import { DecimalPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { TilesmithMultiSelectComponent } from 'ngx-tilesmith';

interface Product {
    id: number;
    name: string;
    stock: number;
}

interface Language {
    code: string;
    label: string;
}

@Component({
    selector: 'app-multi-select-demo',
    imports: [TilesmithMultiSelectComponent, DecimalPipe],
    templateUrl: './multi-select-demo.component.html',
    styleUrl: './multi-select-demo.component.scss',
})
export class MultiSelectDemoComponent {
    readonly tokens = [
        { name: '--ngx-tilesmith-ink', value: '#1d1738 / #f3f0ff', use: 'Text, outlines and the field\'s bottom line' },
        { name: '--ngx-tilesmith-muted', value: '#5d5779 / #b9b2d9', use: 'Placeholder, count and secondary icons' },
        { name: '--ngx-tilesmith-surface', value: '#ffffff / #1f1840', use: 'Panel background' },
        { name: '--ngx-tilesmith-field', value: '#efecf9 / #2e2658', use: 'Field background, dividers and hover' },
        { name: '--ngx-tilesmith-primary', value: '#3b2bd6 / #a99fff', use: 'Open ring, ticked box, links' },
        { name: '--ngx-tilesmith-on-primary', value: '#ffffff / #1d1738', use: 'Tick mark' },
        { name: '--ngx-tilesmith-accent', value: '#ffc93c', use: 'Count badge and focus ring' },
        { name: '--ngx-tilesmith-on-accent', value: '#1d1738', use: 'Text on the accent' },
        { name: '--ngx-tilesmith-selected', value: '#e2ddff / #40357a', use: 'Selected row' },
        { name: '--ngx-tilesmith-danger', value: '#c9361a / #ff8b70', use: 'Clear button on hover' },
        { name: '--ngx-tilesmith-font', value: 'inherit', use: 'Font family' },
        { name: '--ngx-tilesmith-radius-field', value: '0 12px 0 0', use: 'Field corners, any border-radius value' },
        { name: '--ngx-tilesmith-radius-field-hover', value: '0 22px 0 0', use: 'Field corners on hover; follows radius-field when that is set' },
        { name: '--ngx-tilesmith-radius-panel', value: '0 0 34px 0', use: 'Panel corners' },
        { name: '--ngx-tilesmith-radius-mark', value: '0 0 8px 0', use: 'Ticked box corners' },
        { name: '--ngx-tilesmith-radius-badge', value: '0 8px 0 0', use: 'Count badge corners' },
    ];

    readonly products = signal<Product[]>([
        { id: 1, name: 'Writing desk', stock: 284 },
        { id: 2, name: 'Desk lamp', stock: 197 },
        { id: 3, name: 'Office chair', stock: 412 },
        { id: 4, name: 'Bookshelf', stock: 63 },
        { id: 5, name: 'Filing cabinet', stock: 88 },
        { id: 6, name: 'Meeting table', stock: 121 },
        { id: 7, name: 'Whiteboard', stock: 146 },
        { id: 8, name: 'Coat stand', stock: 233 },
        { id: 9, name: 'Footrest', stock: 94 },
        { id: 10, name: 'Monitor arm', stock: 41 },
    ]);

    readonly selectedProducts = signal<(string | number)[]>([1, 3]);

    // A different data shape, to exercise displayProperty / valueProperty.
    readonly languages = signal<Language[]>([
        { code: 'nl', label: 'Nederlands' },
        { code: 'fr', label: 'Français' },
        { code: 'de', label: 'Deutsch' },
        { code: 'en', label: 'English' },
    ]);

    readonly selectedLanguages = signal<(string | number)[]>(['fr']);

    readonly lastEvent = signal<string>('—');

    readonly selectedStock = computed(() => {
        const ids = new Set(this.selectedProducts());
        return this.products()
            .filter((product) => ids.has(product.id))
            .reduce((total, product) => total + product.stock, 0);
    });

    onProductsChange(values: (string | number)[]): void {
        this.selectedProducts.set(values);
        this.lastEvent.set(`selectionChange — ${values.length} product(s)`);
    }

    onProductsClear(): void {
        this.selectedProducts.set([]);
        this.lastEvent.set('clear — products');
    }

    onLanguagesChange(values: (string | number)[]): void {
        this.selectedLanguages.set(values);
        this.lastEvent.set(`selectionChange — ${values.length} language(s)`);
    }

    onLanguagesClear(): void {
        this.selectedLanguages.set([]);
        this.lastEvent.set('clear — languages');
    }
}
