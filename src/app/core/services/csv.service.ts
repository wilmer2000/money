import { Injectable } from '@angular/core';
import * as Papa from 'papaparse';
import { Transaction } from '../../features/transactions/interfaces/transaction.interface';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CsvService {
  parseCsvFile(file: File): Observable<Transaction[]> {
    return new Observable((observer) => {
      Papa.parse(file, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
        complete: (results) => {
          const transactions: Transaction[] = results.data.map((row: any) => ({
            id: crypto.randomUUID(),
            date: row['date'] ?? '',
            reference: row['reference'] ?? '',
            concept: row['concept'] ?? '',
            description: row['description'] ?? '',
            debit: row['debit'] ?? 0,
            credit: row['credit'] ?? 0,
            balance: row['balance'] ?? 0,
          }));

          observer.next(transactions);
          observer.complete();
        },
        error: (error) => {
          observer.error(error);
        },
      });
    });
  }
}
