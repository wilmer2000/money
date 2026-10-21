import { Routes } from '@angular/router';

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
        path: '**',
        redirectTo: '',
        pathMatch: 'full',
      },
    ],
  },
];
