import { Injectable } from '@angular/core';
import * as Papa from 'papaparse';
import { Transaction } from '../../features/transactions/interfaces/transaction.interface';
import { Type } from '../../shared/enums/type.enum';
import { CreditCard } from '../../features/credit-card/interfaces/credit-card.interface';
import { parseDate } from '../utils/date.util';
import { parseAmount } from '../utils/amount.util';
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
          // A record is only valid when it carries a debit or a credit amount;
          // that amount also decides its type (debit -> Expense, credit -> Income).
          const transactions: Transaction[] = results.data
            .map((row: any) => {
              const debit = parseAmount(row.debit);
              const credit = parseAmount(row.credit);

              return {
                id: crypto.randomUUID(),
                ...row,
                debit,
                credit,
                type: debit > 0 ? Type.Expense : Type.Income,
              };
            })
            .filter((row) => row.debit > 0 || row.credit > 0);

          observer.next(transactions);
          observer.complete();
        },
        error: (error) => {
          observer.error(error);
        },
      });
    });
  }

  parseCreditCardCsvFile(file: File): Observable<CreditCard[]> {
    return new Observable((observer) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const creditCards: CreditCard[] = results.data.map((row: any) => ({
            id: String(row['id'] ?? '').trim() || crypto.randomUUID(),
            // An unreadable date still needs a value; 1970 makes it obvious.
            date: parseDate(row['date']) ?? new Date(0),
            cardNumber: String(row['card_number'] ?? '').trim(),
            authorizationNumber: String(row['authorization_number'] ?? '').trim(),
            description: String(row['description'] ?? '').trim(),
            originalAmount: parseAmount(row['original_amount']),
            amountUyu: parseAmount(row['amount_uyu']),
            amountUsd: parseAmount(row['amount_usd']),
          }));

          observer.next(creditCards);
          observer.complete();
        },
        error: (error) => {
          observer.error(error);
        },
      });
    });
  }
}
