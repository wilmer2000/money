import { inject, Injectable, signal } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';
import { FixedPayment } from '../interfaces/fixed-payment.interface';

const STORAGE_KEY = 'fixed-payments';

const DEFAULT_PAYMENTS: FixedPayment[] = [
  { id: 'rent', name: 'Alquiler', state: false, icon: '🏠' },
  { id: 'internet', name: 'Internet', state: false, icon: '🌐' },
  { id: 'utilities', name: 'Servicios', state: false, icon: '💡' },
  { id: 'health', name: 'Salud', state: false, icon: '🩺' },
];

interface StoredFixedPayments {
  month: string;
  payments: FixedPayment[];
}

@Injectable({
  providedIn: 'root',
})
export class FixedPaymentsService {
  private readonly storage = inject(StorageService);
  private readonly _payments = signal<FixedPayment[]>([]);
  private month = '';

  payments = this._payments.asReadonly();

  constructor() {
    const stored = this.storage.getItem<StoredFixedPayments>(STORAGE_KEY);

    this._payments.set(stored?.payments ?? DEFAULT_PAYMENTS);
    this.month = stored?.month ?? '';
    this.checkMonth();
  }

  toggle(id: string): void {
    this.checkMonth();
    this._payments.update((payments) =>
      payments.map((payment) =>
        payment.id === id ? { ...payment, state: !payment.state } : payment,
      ),
    );
    this.save();
  }

  create(data: Pick<FixedPayment, 'name' | 'icon'>): void {
    this.checkMonth();
    this._payments.update((payments) => [
      ...payments,
      { id: crypto.randomUUID(), state: false, ...data },
    ]);
    this.save();
  }

  update(payment: FixedPayment): void {
    this.checkMonth();
    this._payments.update((payments) =>
      payments.map((current) => (current.id === payment.id ? payment : current)),
    );
    this.save();
  }

  remove(id: string): void {
    this.checkMonth();
    this._payments.update((payments) => payments.filter((payment) => payment.id !== id));
    this.save();
  }

  // A new month starts with every payment unchecked.
  private checkMonth(): void {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    if (month === this.month) {
      return;
    }

    this.month = month;
    this._payments.update((payments) => payments.map((payment) => ({ ...payment, state: false })));
    this.save();
  }

  private save(): void {
    this.storage.setItem<StoredFixedPayments>(STORAGE_KEY, {
      month: this.month,
      payments: this._payments(),
    });
  }
}
