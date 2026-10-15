import { inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { Observable, tap } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { StorageService } from '../../../core/services/storage.service';

const STORAGE_KEY = 'DATA_TRANSACTION_KEY';

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly storageService = inject(StorageService);
  private readonly csvService = inject(CsvService);
  private readonly _transactions = signal<Transaction[]>(
    this.storageService.getItem(STORAGE_KEY) ?? [],
  );

  transactions = this._transactions.asReadonly();

  setTransactions(file: File): Observable<Transaction[]> {
    return this.csvService.parseCsvFile(file).pipe(
      tap((transactions) => {
        this._transactions.set(transactions);
        this.storageService.setItem(STORAGE_KEY, transactions);
      }),
    );
  }
}
