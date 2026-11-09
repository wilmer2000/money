import { computed, inject, Injectable, Signal, signal } from '@angular/core';
import type { DateRange } from '../../../core/components/range-date/range-date.component';
import { parseAmount } from '../../../core/utils/amount.util';
import { dateTime } from '../../../core/utils/date.util';
import { CreditCard } from '../../credit-card/interfaces/credit-card.interface';
import { CreditCardService } from '../../credit-card/services/credit-card.service';
import { CategoriesService } from '../../categories/services/categories.service';
import { Transaction } from '../../transactions/interfaces/transaction.interface';
import { TransactionsService } from '../../transactions/services/transactions.service';

const ONE_DAY = 24 * 60 * 60 * 1000;

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly transactionsService = inject(TransactionsService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly categories = inject(CategoriesService);

  private transactions = this.transactionsService.transactions;
  private creditCards = this.creditCardService.creditCards;

  range = signal<DateRange | null>(null);

  inRangeTransactions = computed(() =>
    this.transactions().filter((transaction) => this.inRange(transaction.date)),
  );

  inRangeCards = computed(() => this.creditCards().filter((card) => this.inRange(card.date)));

  income = computed(() =>
    this.inRangeTransactions().reduce((total, transaction) => total + (transaction.credit ?? 0), 0),
  );

  expenses = computed(() =>
    this.inRangeTransactions().reduce((total, transaction) => total + (transaction.debit ?? 0), 0),
  );

  balance = computed(() => this.income() - this.expenses());

  cardsUyu = computed(() =>
    this.inRangeCards().reduce((total, card) => total + parseAmount(card.amountUyu), 0),
  );

  cardsUsd = computed(() =>
    this.inRangeCards().reduce((total, card) => total + parseAmount(card.amountUsd), 0),
  );

  // Fixed service categories shown by the dashboard, in display order.
  private readonly serviceCategories = ['HOUSING', 'INTERNET', 'UTILITIES', 'HEALTH'];

  services = computed(() =>
    this.serviceCategories.map((id) => ({
      id,
      name: this.categories.name(id),
      icon: this.categories.categories().find((category) => category.id === id)?.icon ?? '',
      amount: this.inRangeTransactions().reduce(
        (total, transaction) => total + (transaction.category === id ? transaction.debit : 0),
        0,
      ),
    })),
  );

  // Inclusive on both ends; an empty bound means unbounded.
  private inRange(date: Date): boolean {
    const range = this.range();

    if (!range) {
      return true;
    }

    const value = dateTime(date);

    return (
      (range.from ? value >= dateTime(range.from) : true) &&
      (range.to ? value < dateTime(range.to) + ONE_DAY : true)
    );
  }
}
