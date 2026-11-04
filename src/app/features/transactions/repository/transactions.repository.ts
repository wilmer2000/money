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
      id_category: entity.category ?? '',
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
      category: row['id_category'] ?? '',
      type: row['type'] ?? '',
    };
  }

  // Batch edits still speak `category`; the base writes column names, so the
  // property is translated to the relation column once here.
  override updateFields(ids: string[], patch: Partial<Transaction>): Transaction[] {
    const { category, ...rest } = patch;
    const row = category === undefined ? rest : { ...rest, id_category: category };

    return super.updateFields(ids, row as Partial<Transaction>);
  }
}
