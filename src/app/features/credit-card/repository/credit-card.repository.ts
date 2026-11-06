import { Injectable } from '@angular/core';
import { RepositoryBase } from '../../../core/repository/repository.base';
import { CreditCard } from '../interfaces/credit-card.interface';

@Injectable({
  providedIn: 'root',
})
export class CreditCardRepository extends RepositoryBase<CreditCard> {
  // SQLite identifiers with a hyphen would need quoting everywhere; the table is
  // named credit_card and the feature keeps the "credit-card" name.
  protected override table = 'credit_card';
  protected override defaultOrder = 'date DESC';

  protected toRow(entity: CreditCard): Record<string, unknown> {
    return {
      id: entity.id,
      date: entity.date,
      card_number: entity.cardNumber,
      authorization_number: entity.authorizationNumber || null,
      description: entity.description || null,
      original_amount: entity.originalAmount ?? 0,
      amount_uyu: entity.amountUyu ?? 0,
      amount_usd: entity.amountUsd ?? 0,
      id_category: entity.category ?? '',
      type: entity.type ?? '',
    };
  }

  protected fromRow(row: Record<string, any>): CreditCard {
    return {
      id: row['id'],
      date: new Date(Number(row['date'])),
      cardNumber: row['card_number'] ?? '',
      authorizationNumber: row['authorization_number'] ?? '',
      description: row['description'] ?? '',
      originalAmount: Number(row['original_amount']) || 0,
      amountUyu: Number(row['amount_uyu']) || 0,
      amountUsd: Number(row['amount_usd']) || 0,
      category: row['id_category'] ?? '',
      type: row['type'] ?? '',
    };
  }
}
