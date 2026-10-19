import { inject, Injectable } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { SqlService } from '../../../core/services/sql.service';

@Injectable({
  providedIn: 'root',
})
export class TransactionsRepository {
  private readonly sqliteService = inject(SqlService);

  async insetBulk(transactions: Transaction[]): Promise<Transaction[]> {
    if (!this.sqliteService.database || transactions.length === 0) {
      return [];
    }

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

      // This writes directly to the sql.js Database, bypassing SqlService's write
      // path, so persistence has to be requested explicitly here.
      await this.sqliteService.persist();

      return this.findAll();
    } catch (error) {
      this.sqliteService.database.run('ROLLBACK;');
      await this.sqliteService.persist();
      console.error('Error insertando transacciones en SQLite:', error);
      throw error;
    }
  }

  findAll(): Transaction[] {
    const query = `
      SELECT * 
      FROM transactions 
      ORDER BY date DESC;
    `;
    const rows = this.sqliteService.query<Transaction>(query);

    return rows.map((row) => ({
      id: row.id,
      date: row.date,
      reference: row.reference,
      concept: row.concept,
      description: row.description ?? '',
      debit: Number(row.debit) || 0,
      credit: Number(row.credit) || 0,
      balance: Number(row.balance) || 0,
    }));
  }
}
