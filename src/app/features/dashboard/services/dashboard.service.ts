import { computed, inject, Injectable, signal } from '@angular/core';
import type { DateRange } from '../../../core/components/form/range-date/range-date.component';
import { dateOnly } from '../../../core/utils/date.util';
import { inRange } from '../../../shared/utils/dates.util';
import { TransactionsService } from '../../transactions/services/transactions.service';
import { Transaction } from '../../transactions/interfaces/transaction.interface';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly transactionsService = inject(TransactionsService);

  private transactions = this.transactionsService.transactions;

  range = signal<DateRange | null>(null);

  // First and last transaction date (yyyy-mm-dd) in the DB, for the month/year selectors.
  bounds = computed<{ min: string; max: string } | null>(() => {
    let min = '';
    let max = '';

    for (const transaction of this.transactions()) {
      const date = dateOnly(transaction.date);

      if (!date) {
        continue;
      }

      if (!min || date < min) {
        min = date;
      }

      if (!max || date > max) {
        max = date;
      }
    }

    return min ? { min, max } : null;
  });

  inRangeTransactions = computed(() =>
    this.transactions().filter((transaction) => inRange(transaction.date, this.range())),
  );

  income = computed(() =>
    this.inRangeTransactions()
      .filter((t: Transaction) => t.category)
      .reduce((total, transaction) => total + (transaction.credit ?? 0), 0),
  );

  expenses = computed(() =>
    // Los débitos se guardan en negativo
    this.inRangeTransactions().reduce(
      (total, transaction) => total + Math.abs(transaction.debit ?? 0),
      0,
    ),
  );

  balance = computed(() => this.income() - this.expenses());
}
