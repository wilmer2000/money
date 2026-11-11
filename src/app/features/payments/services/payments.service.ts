import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { parseDate } from '../../../core/utils/date.util';
import { PaymentFormData } from '../interfaces/payment-form-data.interface';
import { Payment } from '../interfaces/payment.interface';
import { PaymentsRepository } from '../repository/payments.repository';
import { findPaymentDuplicateGroups, freshPaymentRows } from '../utils/duplicate.util';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {
  private readonly repository = inject(PaymentsRepository);
  private readonly csvService = inject(CsvService);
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

  // Parses and filters the file without writing it; save() persists the preview.
  preview(file: File): Observable<Payment[]> {
    const existing = this._payments();

    return this.csvService
      .parsePaymentsCsvFile(file)
      .pipe(map((rows) => freshPaymentRows(rows, existing)));
  }

  async save(rows: Payment[]): Promise<void> {
    await this.repository.save(rows);
    this._payments.set(this.repository.findAll());
  }
}
