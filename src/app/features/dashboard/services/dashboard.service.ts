import { computed, inject, Injectable, Signal } from '@angular/core';
import { Transaction } from '../../transactions/interfaces/transaction.interface';
import { TransactionsService } from '../../transactions/services/transactions.service';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly transactions: Signal<Transaction[]> = inject(TransactionsService).transactions;

  readonly income = computed(() =>
    this.transactions().reduce((total, transaction) => total + (transaction.credit ?? 0), 0),
  );

  readonly expenses = computed(() =>
    this.transactions().reduce((total, transaction) => total + (transaction.debit ?? 0), 0),
  );

  readonly balance = computed(() => this.income() - this.expenses());
}
