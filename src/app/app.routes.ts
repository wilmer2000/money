import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./core/components/base/base.component').then((m) => m.Base),
    children: [
      {
        path: 'transactions',
        loadComponent: () =>
          import('./features/transactions/components/transactions/transactions.component').then(
            (m) => m.Transactions,
          ),
      },
      {
        path: '**',
        redirectTo: 'transactions',
        pathMatch: 'full',
      },
    ],
  },
];
