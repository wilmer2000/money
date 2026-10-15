import { inject, Injectable, signal } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { Observable, tap } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { TransactionsRepository } from '../repository/transactions.repository';

@Injectable({
  providedIn: 'root',
})
export class TransactionsService {
  private readonly repository = inject(TransactionsRepository);
  private readonly csvService = inject(CsvService);
  private readonly _transactions = signal<Transaction[]>([]);

  transactions = this._transactions.asReadonly();

  upload(file: File): Observable<Transaction[]> {
    return this.csvService.parseCsvFile(file).pipe(
      tap((transactions) => {
        this.repository.insetBulk(transactions);
      }),
    );
  }
}
