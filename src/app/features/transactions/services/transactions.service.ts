import { inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { Observable, switchMap, tap } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { TransactionsRepository } from '../repository/transactions.repository';

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly repository = inject(TransactionsRepository);
  private readonly csvService = inject(CsvService);
  private _transactions = signal<Transaction[]>([]);

  transactions = this._transactions.asReadonly();

  initLoadData(): void {
    this._transactions.set(this.repository.findAll());
  }

  editSelected(ids: string[], patch: Partial<Transaction>): void {
    this.repository.updateFields(ids, patch);
    this._transactions.set(this.repository.findAll());
  }

  upload(file: File): Observable<Transaction[]> {
    return this.csvService.parseCsvFile(file).pipe(
      switchMap((transactions) => {
        return this.repository.save(transactions);
      }),
      tap(() => this._transactions.set(this.repository.findAll())),
    );
  }
}
