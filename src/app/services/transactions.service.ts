import { inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { Observable, tap } from 'rxjs';
import { CsvService } from './csv.service';

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly csvService = inject(CsvService);
  private readonly _transactions = signal<Transaction[]>([]);

  transactions = this._transactions.asReadonly();

  setTransactions(file: File): Observable<Transaction[]> {
    return this.csvService
      .parseCsvFile(file)
      .pipe(tap((transactions) => this._transactions.set(transactions)));
  }
}
