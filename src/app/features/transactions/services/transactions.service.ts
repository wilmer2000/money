import { computed, inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { TransactionFormData } from '../interfaces/transaction-form-data.interface';
import { map, Observable } from 'rxjs';
import { parseDate } from '../../../core/utils/date.util';
import { parseAmount } from '../../../core/utils/amount.util';
import { CsvService } from '../../../core/services/csv.service';
import { TransactionsRepository } from '../repository/transactions.repository';
import { findDuplicateGroups, splitUploadRows } from '../utils/duplicates.util';
import { CategoriesService } from '../../categories/services/categories.service';

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly repository = inject(TransactionsRepository);
  private readonly csvService = inject(CsvService);
  private readonly categories = inject(CategoriesService);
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

  private toEntity(data: TransactionFormData): Omit<Transaction, 'id'> {
    const amount = parseAmount(data.amount);
    const debit = data.direction === 'credit' ? 0 : amount;
    const credit = data.direction === 'credit' ? amount : 0;

    return {
      date: parseDate(data.date) ?? new Date(),
      reference: data.reference.trim(),
      concept: data.concept.trim(),
      description: data.description.trim(),
      debit,
      credit,
      balance: debit - credit,
      category: data.category,
      type: data.type,
    };
  }

  removeSelected(ids: string[]): void {
    if (ids.length === 0) {
      return;
    }

    this.repository.removeAll(ids);
    this._transactions.set(this.repository.findAll());
  }

  // Parses and filters the file without writing it; save() persists the preview.
  preview(file: File): Observable<Transaction[]> {
    const existing = this._transactions();

    return this.csvService.parseCsvFile(file).pipe(
      map((rows) => {
        const normalized = rows.map((row) => ({
          ...row,
          category: this.categories.resolve(row.category),
        }));

        return splitUploadRows(normalized, existing).fresh;
      }),
    );
  }

  async save(rows: Transaction[]): Promise<void> {
    await this.repository.save(rows);
    this._transactions.set(this.repository.findAll());
  }
}
