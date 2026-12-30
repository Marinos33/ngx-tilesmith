import { Component, signal } from '@angular/core';
import { TilesmithButtonComponent, TilesmithMenuItem, TilesmithSidebarComponent } from 'ngx-tilesmith';

import { TILESMITH_VERSION_LABEL } from '../../version';

@Component({
    selector: 'app-sidebar-demo',
    imports: [TilesmithButtonComponent, TilesmithSidebarComponent],
    templateUrl: './sidebar-demo.component.html',
    styleUrls: ['./sidebar-demo.component.scss'],
})
export class SidebarDemoComponent {
    menuItems = signal<TilesmithMenuItem[]>([
        { name: 'Dashboard', icon: 'dashboard', link: '/dashboard' },
        {
            name: 'Users',
            icon: 'people',
            badge: 12,
            subItems: [
                { name: 'All Users', icon: 'group', link: '/users' },
                { name: 'Add User', icon: 'person_add', link: '/users/add' },
                { name: 'User Roles', icon: 'admin_panel_settings', link: '/users/roles' },
            ],
        },
        {
            name: 'Reports',
            icon: 'assessment',
            subItems: [
                { name: 'Sales Report', link: '/reports/sales' },
                { name: 'Analytics', link: '/reports/analytics' },
                {
                    name: 'Archive',
                    icon: 'inventory',
                    subItems: [
                        { name: 'Monthly Summary', link: '/reports/monthly' },
                        { name: 'Yearly Overview', link: '/reports/yearly' },
                    ],
                },
            ],
        },
        { name: 'Orders', icon: 'shopping_cart', link: '/orders', badge: 'New' },
        { name: 'Customers', icon: 'contacts', link: '/customers' },
        { name: 'Settings', icon: 'settings', link: '/settings' },
        { name: 'Help', icon: 'help', disabled: true, action: () => undefined },
    ]);

    bottomText = signal(`${TILESMITH_VERSION_LABEL} · Tilesmith`);

    /** Reported by `(activeItemChange)` — the sidebar tells us, we don't re-derive it. */
    activeItemName = signal<string>('none');
    externalSearch = signal('');
    searchEvents = signal(0);

    onMenuItemClick(item: TilesmithMenuItem): void {
        console.log('Menu item clicked:', item.name);
        // The demo routes don't exist, so router matching never highlights
        // anything here — the caller owns the active state instead.
        this.setActiveByName(item.name);
    }

    onActiveItemChange(item: TilesmithMenuItem | null): void {
        this.activeItemName.set(item?.name ?? 'none');
    }

    /**
     * Rewrites the `active` flag on a new array: mutating the existing objects
     * in place would leave the `menuItems` signal unchanged, so the sidebar
     * would never recompute.
     */
    private setActiveByName(name: string): void {
        const mark = (items: TilesmithMenuItem[]): TilesmithMenuItem[] =>
            items.map((item) => ({
                ...item,
                active: item.name === name,
                subItems: item.subItems ? mark(item.subItems) : undefined,
            }));

        this.menuItems.update(mark);
    }

    onSearchChange(value: string): void {
        console.log('Search:', value);
    }

    onCollapsedChange(collapsed: boolean): void {
        console.log('Rail collapsed:', collapsed);
    }
}
