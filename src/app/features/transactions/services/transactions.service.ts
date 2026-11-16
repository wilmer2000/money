import { computed, inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { TransactionFormData } from '../interfaces/transaction-form-data.interface';
import { map, Observable } from 'rxjs';
import { parseDate, dateOnly } from '../../../core/utils/date.util';
import { parseAmount } from '../../../core/utils/amount.util';
import { CsvService } from '../../../core/services/csv.service';
import { Type } from '../../../shared/enums/type.enum';
import { TransactionsRepository } from '../repository/transactions.repository';
import { findDuplicateGroups, splitUploadRows } from '../utils/transaction-duplicates.util';
import { CategoriesService } from '../../categories/services/categories.service';
import { RulesService } from '../../rules/services/rules.service';
import { matchRuleCategory } from '../../rules/utils/rule-category.util';
import { ChartData } from '../../../core/components/chart/chart-data.interface';

const MONTH = new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric' });
const COLORS = { debit: 'hsl(10 70% 55%)', credit: 'hsl(150 70% 50%)' };

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly repository = inject(TransactionsRepository);
  private readonly csvService = inject(CsvService);
  private readonly categories = inject(CategoriesService);
  private readonly rules = inject(RulesService);
  private _transactions = signal<Transaction[]>([]);

  transactions = this._transactions.asReadonly();
  duplicates = computed(() => findDuplicateGroups(this._transactions()));

  initLoadData(): void {
    this._transactions.set(this.repository.findAll());
  }

  editSelected(ids: string[], patch: Partial<Transaction>): void {
    this.repository.updateFields(ids, patch);
    this._transactions.set(this.repository.findAll());
  }

  addTransaction(data: TransactionFormData): void {
    this.repository.create({ id: crypto.randomUUID(), ...this.toEntity(data) });
    this._transactions.set(this.repository.findAll());
  }

  updateTransaction(id: string, data: TransactionFormData): void {
    this.editSelected([id], this.toEntity(data));
  }

  removeSelected(ids: string[]): void {
    if (ids.length === 0) {
      return;
    }

    this.repository.removeAll(ids);
    this._transactions.set(this.repository.findAll());
  }

  // Parses the file without writing it; save() persists the fresh rows.
  preview(
    file: File,
  ): Observable<{ rows: Transaction[]; fresh: Transaction[]; duplicates: Transaction[] }> {
    const existing = this._transactions();

    return this.csvService
      .parseCsvFile(
        file,
        (row): Transaction => {
          const debit = parseAmount(row.debit);
          const credit = parseAmount(row.credit);

          return {
            id: crypto.randomUUID(),
            ...row,
            debit,
            credit,
            type: debit < 0 ? Type.Expense : Type.Income,
          };
        },
        ['date', 'debit', 'credit'],
      )
      .pipe(
        map((rows) => {
          const rules = this.rules.forType('transactions');
          const normalized = rows.map((row) => ({
            ...row,
            category:
              this.categories.resolve(row.category) ||
              matchRuleCategory([row.reference, row.concept, row.description], rules),
          }));

          const split = splitUploadRows(normalized, existing);

          return {
            rows: normalized,
            fresh: split.fresh,
            duplicates: split.duplicates.map((match) => match.transaction),
          };
        }),
      );
  }

  async save(rows: Transaction[]): Promise<void> {
    await this.repository.save(rows);
    this._transactions.set(this.repository.findAll());
  }

  getGraph(selection: Record<string, string[]>): ChartData[] {
    const year = new Date().getFullYear();
    const dates = selection['date'] ?? [];
    const from = dates[0] || `${year}-01-01`;
    const to = dates[1] || `${year}-12-31`;
    const type = selection['type']?.[0] ?? 'all';
    const categories = selection['category'] ?? [];
    const column = (selection['search-column']?.[0] ?? 'concept') as keyof Transaction;
    const text = (selection['search-text']?.[0] ?? '').toLowerCase();
    const byYear = from.slice(0, 4) !== to.slice(0, 4);

    const periods = new Map<string, { debit: number; credit: number }>();

    for (const transaction of this._transactions()) {
      const date = dateOnly(transaction.date);
      const matches =
        (type === 'all' || String(transaction.type) === (type === 'none' ? '' : type)) &&
        (!categories.length ||
          categories.includes('all') ||
          categories.some(
            (value) => String(transaction.category) === (value === 'none' ? '' : value),
          )) &&
        (!from || date >= from) &&
        (!to || date <= to) &&
        (!text || String(transaction[column]).toLowerCase().includes(text));

      if (!matches) {
        continue;
      }

      const period = byYear ? date.slice(0, 4) : date.slice(0, 7);
      const totals = periods.get(period) ?? { debit: 0, credit: 0 };

      totals.debit += transaction.debit;
      totals.credit += transaction.credit;
      periods.set(period, totals);
    }

    return [...periods]
      .sort(([a], [b]) => a.localeCompare(b))
      .flatMap(([period, totals]) => {
        const label = byYear ? period : MONTH.format(new Date(`${period}-01T00:00:00`));

        return [
          {
            label,
            series: 'Débito',
            color: COLORS.debit,
            value: Math.abs(totals.debit),
            tooltipValue: totals.debit,
          },
          { label, series: 'Crédito', color: COLORS.credit, value: totals.credit },
        ];
      });
  }

  private toEntity(data: TransactionFormData): Omit<Transaction, 'id'> {
    return {
      date: parseDate(data.date) ?? new Date(),
      reference: data.reference.trim(),
      concept: data.concept.trim(),
      description: data.description.trim(),
      debit: parseAmount(data.debit),
      credit: parseAmount(data.credit),
      balance: parseAmount(data.balance),
      category: data.category,
      type: data.type,
    };
  }
}
