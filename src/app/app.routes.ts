import { Routes } from '@angular/router';
import { canAccess } from './features/login/guards/can-access.guard';
import { canLeaveUpload } from './features/uploader/guards/can-leave-upload.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/login/components/login/login.component').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [canAccess],
    loadComponent: () => import('./core/components/layout/base/base.component').then((m) => m.Base),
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
        path: 'payments',
        loadComponent: () =>
          import('./features/payments/components/payments/payments.component').then(
            (m) => m.Payments,
          ),
      },
      {
        path: 'rules',
        loadComponent: () =>
          import('./features/rules/components/rules/rules.component').then((m) => m.Rules),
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
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full',
  },
];
