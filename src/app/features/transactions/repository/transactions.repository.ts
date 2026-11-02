import { Injectable } from '@angular/core';
import { Transaction } from '../interfaces/transaction.interface';
import { RepositoryBase } from '../../../core/repository/repository.base';

@Injectable({
  providedIn: 'root',
})
export class TransactionsRepository extends RepositoryBase<Transaction> {
  protected override table = 'transactions';
  protected override defaultOrder = 'CAST(date AS INTEGER) DESC';

  protected toRow(entity: Transaction): Record<string, unknown> {
    return {
      id: entity.id,
      date: entity.date,
      reference: entity.reference ?? '',
      concept: entity.concept ?? '',
      description: entity.description ?? '',
      debit: entity.debit ?? 0,
      credit: entity.credit ?? 0,
      balance: entity.balance ?? 0,
      category: entity.category ?? '',
      type: entity.type ?? '',
    };
  }

  protected fromRow(row: Record<string, any>): Transaction {
    return {
      id: row['id'],
      date: row['date'],
      reference: row['reference'],
      concept: row['concept'],
      description: row['description'] ?? '',
      debit: Number(row['debit']) || 0,
      credit: Number(row['credit']) || 0,
      balance: Number(row['balance']) || 0,
      category: row['category'] ?? '',
      type: row['type'] ?? '',
    };
  }
}
