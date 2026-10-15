import { inject, Injectable } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { SqlService } from '../../../core/services/sql.service';

@Injectable({
  providedIn: 'root',
})
export class TransactionsRepository {
  private readonly sqliteService = inject(SqlService);

  insetBulk(transactions: Transaction[]): void {
    if (!this.sqliteService.database || transactions.length === 0) return;

    const sql = `
      INSERT OR REPLACE INTO transactions 
      (id, date, reference, concept, description, debit, credit, balance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?);
  `;

    this.sqliteService.database.run('BEGIN TRANSACTION;');

    try {
      const stmt = this.sqliteService.database.prepare(sql);

      for (const t of transactions) {
        stmt.run([
          t.id,
          t.date instanceof Date ? t.date.toISOString() : t.date,
          t.reference,
          t.concept,
          t.description || null,
          t.debit ?? 0,
          t.credit ?? 0,
          t.balance ?? 0,
        ]);
      }

      stmt.free();
      this.sqliteService.database.run('COMMIT;');
    } catch (error) {
      this.sqliteService.database.run('ROLLBACK;');
      console.error('Error insertando transacciones en SQLite:', error);
      throw error;
    }
  }
}
