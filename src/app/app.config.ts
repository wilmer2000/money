import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  isDevMode,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { SqlService } from './core/services/sql.service';
import { TransactionsService } from './features/transactions/services/transactions.service';
import { CreditCardService } from './features/credit-card/services/credit-card.service';
import { PaymentService } from './features/payments/services/payments.service';
import { CategoriesService } from './features/categories/services/categories.service';
import { RulesService } from './features/rules/services/rules.service';
import { provideServiceWorker } from '@angular/service-worker';

async function initLoadData() {
  const sqlService = inject(SqlService);
  const transactionsService = inject(TransactionsService);
  const creditCardService = inject(CreditCardService);
  const paymentService = inject(PaymentService);
  const categoriesService = inject(CategoriesService);
  const rulesService = inject(RulesService);

  await sqlService.initDatabase();

  categoriesService.initLoadData();
  transactionsService.initLoadData();
  creditCardService.initLoadData();
  paymentService.initLoadData();
  rulesService.initLoadData();
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAppInitializer(initLoadData),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
