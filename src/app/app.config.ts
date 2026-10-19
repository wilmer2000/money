import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { SqlService } from './core/services/sql.service';
import { TransactionsService } from './features/transactions/services/transactions.service';

async function initLoadData() {
  const sqlService = inject(SqlService);
  const transactionsService = inject(TransactionsService);

  await sqlService.initDatabase();

  transactionsService.initLoadData();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAppInitializer(initLoadData),
  ],
};
