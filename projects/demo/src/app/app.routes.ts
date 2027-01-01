import { Routes } from '@angular/router';
import { DEMO_ROUTES } from './demo-pages';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        title: 'Tilesmith, an Angular UI component library',
        loadComponent: () => import('./pages/home.component').then(m => m.HomeComponent),
    },
    ...DEMO_ROUTES,
];
