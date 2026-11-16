import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { parseDate } from '../../../core/utils/date.util';
import { Type } from '../../../shared/enums/type.enum';
import { PaymentFormData } from '../interfaces/payment-form-data.interface';
import { Payment, PaymentStatus } from '../interfaces/payment.interface';
import { PaymentsRepository } from '../repository/payments.repository';
import { RulesService } from '../../rules/services/rules.service';
import { matchRuleCategory } from '../../rules/utils/rule-category.util';
import { findPaymentDuplicateGroups, freshPaymentRows } from '../utils/duplicates.util';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly repository = inject(PaymentsRepository);
  private readonly csvService = inject(CsvService);
  private readonly rules = inject(RulesService);
  private readonly _payments = signal<Payment[]>([]);

  payments = this._payments.asReadonly();
  duplicates = computed(() => findPaymentDuplicateGroups(this._payments()));

  initLoadData(): void {
    this._payments.set(this.repository.findAll());
  }

  editSelected(ids: string[], patch: Partial<Payment>): void {
    this.repository.updateFields(ids, patch);
    this._payments.set(this.repository.findAll());
  }

  updatePayment(id: string, data: PaymentFormData): void {
    this.repository.update({
      id,
      date: parseDate(data.date) ?? new Date(),
      transactionType: data.transactionType.trim(),
      referenceNumber: data.referenceNumber.trim(),
      concept: data.concept.trim(),
      category: data.category,
      type: data.type,
      origin: data.origin.trim(),
      destination: data.destination.trim(),
      status: data.status,
      amount: data.amount.trim(),
    });
    this._payments.set(this.repository.findAll());
  }

  removeSelected(ids: string[]): void {
    if (ids.length === 0) {
      return;
    }

    this.repository.removeAll(ids);
    this._payments.set(this.repository.findAll());
  }

  // Parses the file without writing it; save() persists whatever preview returns.
  preview(file: File): Observable<{ rows: Payment[]; duplicates: Payment[] }> {
    const existing = this._payments();

    return this.csvService
      .parseCsvFile(
        file,
        (row): Payment => ({
          id: String(row['id'] ?? '').trim() || crypto.randomUUID(),
          date: parseDate(row['date']) ?? new Date(0),
          transactionType: String(row['transaction_type'] ?? '').trim(),
          referenceNumber: String(row['reference_number'] ?? '').trim(),
          concept: String(row['concept'] ?? '').trim(),
          category: String(row['category'] ?? '').trim(),
          type: String(row['type'] ?? '').trim() as Type,
          origin: String(row['origin'] ?? '').trim(),
          destination: String(row['destination'] ?? '').trim(),
          status: String(row['status'] ?? '').trim() as PaymentStatus,
          amount: String(row['amount'] ?? '').trim(),
        }),
        ['date', 'amount'],
      )
      .pipe(
        map((rows) => {
          const rules = this.rules.forType('payments');
          const all = rows.map((row) => ({
            ...row,
            category:
              row.category ||
              matchRuleCategory(
                [
                  row.transactionType,
                  row.referenceNumber,
                  row.concept,
                  row.origin,
                  row.destination,
                ],
                rules,
              ),
          }));
          const fresh = freshPaymentRows(all, existing);
          const freshRows = new Set(fresh);
          const duplicates = all.filter((row) => !freshRows.has(row));

          return { rows: all, duplicates };
        }),
      );
  }

  async save(rows: Payment[]): Promise<void> {
    await this.repository.save(rows);
    this._payments.set(this.repository.findAll());
  }
}
