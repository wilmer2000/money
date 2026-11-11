import { Injectable } from '@angular/core';
import { RepositoryBase } from '../../../core/repository/repository.base';
import { Payment } from '../interfaces/payment.interface';

@Injectable({
  providedIn: 'root',
})
export class PaymentsRepository extends RepositoryBase<Payment> {
  protected override table = 'payments';
  protected override defaultOrder = 'date DESC';

  protected toRow(entity: Payment): Record<string, unknown> {
    return {
      id: entity.id,
      date: entity.date,
      transaction_type: entity.transactionType ?? '',
      reference_number: entity.referenceNumber ?? '',
      concept: entity.concept ?? '',
      id_category: entity.category ?? '',
      type: entity.type ?? '',
      origin: entity.origin ?? '',
      destination: entity.destination ?? '',
      status: entity.status ?? '',
      amount: entity.amount ?? '',
    };
  }

  // Batch edits speak entity property names; the base writes column names, so
  // camelCase keys are translated once here.
  override updateFields(ids: string[], patch: Partial<Payment>): Payment[] {
    const columns: Record<string, string> = {
      transactionType: 'transaction_type',
      referenceNumber: 'reference_number',
      category: 'id_category',
    };
    const row = Object.fromEntries(
      Object.entries(patch).map(([key, value]) => [columns[key] ?? key, value]),
    );

    return super.updateFields(ids, row as Partial<Payment>);
  }

  protected fromRow(row: Record<string, any>): Payment {
    return {
      id: row['id'],
      date: new Date(Number(row['date'])),
      transactionType: row['transaction_type'] ?? '',
      referenceNumber: row['reference_number'] ?? '',
      concept: row['concept'] ?? '',
      category: row['id_category'] ?? '',
      type: row['type'] ?? '',
      origin: row['origin'] ?? '',
      destination: row['destination'] ?? '',
      status: row['status'] ?? '',
      amount: String(row['amount'] ?? ''),
    };
  }
}
