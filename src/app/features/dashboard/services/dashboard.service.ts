import { computed, inject, Injectable, signal } from '@angular/core';
import type { DateRange } from '../../../core/components/form/range-date/range-date.component';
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

  inRangeTransactions = computed(() =>
    this.transactions().filter((transaction) => inRange(transaction.date, this.range())),
  );

  income = computed(() =>
    this.inRangeTransactions().filter((t: Transaction)=> t.category).reduce((total, transaction) => total + (transaction.credit ?? 0), 0),
  );

  expenses = computed(() =>
    this.inRangeTransactions().reduce((total, transaction) => total + (transaction.debit ?? 0), 0),
  );

  balance = computed(() => this.income() - this.expenses());
}
