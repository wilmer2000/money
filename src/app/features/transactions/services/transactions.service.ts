import { computed, inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { TransactionFormData } from '../interfaces/transaction-form-data.interface';
import { Observable, switchMap, tap } from 'rxjs';
import { parseDate } from '../../../core/utils/date.util';
import { parseAmount } from '../../../core/utils/amount.util';
import { CsvService } from '../../../core/services/csv.service';
import { TransactionsRepository } from '../repository/transactions.repository';
import { UploadResult } from '../interfaces/upload-result.interface';
import { findDuplicateGroups, splitUploadRows } from '../utils/duplicates.util';

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly repository = inject(TransactionsRepository);
  private readonly csvService = inject(CsvService);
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
    const amount = parseAmount(data.amount);
    const debit = data.direction === 'credit' ? 0 : amount;
    const credit = data.direction === 'credit' ? amount : 0;

    const entity: Transaction = {
      id: crypto.randomUUID(),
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

    this.repository.create(entity);
    this._transactions.set(this.repository.findAll());
  }

  removeSelected(ids: string[]): void {
    if (ids.length === 0) {
      return;
    }

    this.repository.removeAll(ids);
    this._transactions.set(this.repository.findAll());
  }

  upload(file: File): Observable<UploadResult> {
    const existing = this._transactions();

    return this.csvService.parseCsvFile(file).pipe(
      switchMap(async (rows) => {
        const { fresh, duplicates } = splitUploadRows(rows, existing);

        await this.repository.save(fresh);

        return { saved: fresh.length, duplicates };
      }),
      tap(() => this._transactions.set(this.repository.findAll())),
    );
  }
}
