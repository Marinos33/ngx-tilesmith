import { Component, signal } from '@angular/core';
import {
    TilesmithHeaderConfig,
    TilesmithLanguageChangeEvent,
    TilesmithNavItem,
    TilesmithQuickNavItem,
    TilesmithThemeChangeEvent,
    TilesmithHeaderComponent,
} from 'ngx-tilesmith';

@Component({
    selector: 'app-header-demo',
    imports: [TilesmithHeaderComponent],
    templateUrl: './header-demo.component.html',
    styleUrls: ['./header-demo.component.scss'],
})
export class HeaderDemoComponent {
    config = signal<TilesmithHeaderConfig>({
        title: 'Acme Dashboard',
        showHomeButton: true,
        homeRoute: '/',
        showSettingsButton: true,
        settingsRoute: '/settings',
        showThemeToggle: true,
        showLanguageSelector: true,
        showQuickNav: true,
        showLogoutButton: true,
    });

    navItems = signal<TilesmithNavItem[]>([
        { label: 'Notifications', route: '/notifications', icon: 'notifications', badge: 5 },
        { label: 'Messages', route: '/messages', icon: 'mail', badge: 'New' },
        { label: 'Help', route: '/help', icon: 'help', tooltip: 'Help Center' },
    ]);

    quickNavItems = signal<TilesmithQuickNavItem[]>([
        { icon: 'dashboard', label: 'Dashboard', route: '/dashboard' },
        { icon: 'analytics', label: 'Analytics', route: '/analytics' },
        { icon: 'people', label: 'Users', route: '/users' },
        { icon: 'settings', label: 'Settings', route: '/settings' },
    ]);

    onThemeChange(event: TilesmithThemeChangeEvent): void {
        console.log('Theme changed to:', event.isDark);
    }

    onLanguageChange(event: TilesmithLanguageChangeEvent): void {
        console.log('Language changed to:', event.language);
    }

    onLogout(): void {
        console.log('Logout requested');
    }
}
