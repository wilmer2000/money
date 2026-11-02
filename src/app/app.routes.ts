import type { CanDeactivateFn } from '@angular/router';
import { Routes } from '@angular/router';
import type { Uploader } from './features/uploader/components/uploader/uploader.component';

const canLeaveUpload: CanDeactivateFn<Uploader> = (component) => component.canDeactivate();

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./core/components/base/base.component').then((m) => m.Base),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/dashboard/components/dashboard/dashboard.component').then(
            (m) => m.Dashboard,
          ),
      },
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/components/transactions/transactions.component').then(
            (m) => m.Transactions,
          ),
      },
      {
        path: 'credit-card',
        loadComponent: () =>
          import('./features/credit-card/components/credit-card/credit-card.component').then(
            (m) => m.CreditCards,
          ),
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./features/reports/components/reports/reports.component').then((m) => m.Reports),
      },
      {
        path: 'upload',
        loadComponent: () =>
          import('./features/uploader/components/uploader/uploader.component').then(
            (m) => m.Uploader,
          ),
        canDeactivate: [canLeaveUpload],
      },
      {
        path: 'config',
        loadComponent: () =>
          import('./features/config/components/config/config.component').then((m) => m.Config),
      },
      {
        path: '**',
        redirectTo: '',
        pathMatch: 'full',
      },
    ],
  },
];
