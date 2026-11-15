import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Observable, filter, map, take } from 'rxjs';
import { Container } from '../../../../shared/components/container/container.component';
import { ModalService } from '../../../../core/services/modal.service';
import { TransactionsService } from '../../../transactions/services/transactions.service';
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { PaymentService } from '../../../payments/services/payments.service';
import type { Transaction } from '../../../transactions/interfaces/transaction.interface';
import type { CreditCard } from '../../../credit-card/interfaces/credit-card.interface';
import type { Payment } from '../../../payments/interfaces/payment.interface';
import { TransactionsWizard } from '../transactions-wizard/transactions-wizard.component';
import { CreditCardWizard } from '../credit-card-wizard/credit-card-wizard.component';
import { PaymentsWizard } from '../payments-wizard/payments-wizard.component';
import { UploaderItem } from '../uploader-item/uploader-item.component';

type UploadStep = 'select' | 'transactions' | 'credit-card' | 'payments';

@Component({
  selector: 'app-uploader',
  templateUrl: './uploader.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Container, TransactionsWizard, CreditCardWizard, PaymentsWizard, UploaderItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Uploader {
  private readonly transactionsService = inject(TransactionsService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly paymentService = inject(PaymentService);
  private readonly modal = inject(ModalService);

  private pendingTransactions: Transaction[] = [];
  private pendingCreditCards: CreditCard[] = [];
  private pendingPayments: Payment[] = [];

  step = signal<UploadStep>('select');
  pendingRows = signal(0);
  saving = signal(false);

  duplicates = computed(() => {
    switch (this.step()) {
      case 'transactions':
        return this.transactionsService.duplicates().length;
      case 'credit-card':
        return this.creditCardService.duplicates().length;
      case 'payments':
        return this.paymentService.duplicates().length;
      default:
        return 0;
    }
  });

  // Parses the file and shows its rows as a preview; nothing is stored yet.
  selectFile(event: Event, step: Exclude<UploadStep, 'select'>): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    input.value = '';

    if (step === 'transactions') {
      this.transactionsService.preview(file).subscribe({
        next: (rows) => {
          this.pendingTransactions = rows;
          this.pendingCreditCards = [];
          this.pendingPayments = [];
          this.pendingRows.set(rows.length);
          this.step.set('transactions');
        },
        error: (error: unknown) => this.showParseError(error),
      });
      return;
    }

    if (step === 'payments') {
      this.paymentService.preview(file).subscribe({
        next: (rows) => {
          this.pendingPayments = rows;
          this.pendingTransactions = [];
          this.pendingCreditCards = [];
          this.pendingRows.set(rows.length);
          this.step.set('payments');
        },
        error: (error: unknown) => this.showParseError(error),
      });
      return;
    }

    this.creditCardService.preview(file).subscribe({
      next: (rows) => {
        this.pendingCreditCards = rows;
        this.pendingTransactions = [];
        this.pendingPayments = [];
        this.pendingRows.set(rows.length);
        this.step.set('credit-card');
      },
      error: (error: unknown) => this.showParseError(error),
    });
  }

  private showParseError(error: unknown): void {
    this.modal.open({
      title: 'No se pudo leer el archivo',
      subtitle:
        error instanceof Error ? error.message : 'Revisá que sea un CSV válido e intentá de nuevo.',
      type: 'error',
      buttons: { okButton: false, closeButton: true },
    });
  }

  async save(): Promise<void> {
    if (this.pendingRows() === 0 || this.saving()) {
      return;
    }

    this.saving.set(true);

    try {
      if (this.step() === 'transactions') {
        await this.transactionsService.save(this.pendingTransactions);
        this.pendingTransactions = [];
      } else if (this.step() === 'credit-card') {
        await this.creditCardService.save(this.pendingCreditCards);
        this.pendingCreditCards = [];
      } else if (this.step() === 'payments') {
        await this.paymentService.save(this.pendingPayments);
        this.pendingPayments = [];
      }

      this.pendingRows.set(0);
    } finally {
      this.saving.set(false);
    }
  }

  back(): void {
    this.pendingTransactions = [];
    this.pendingCreditCards = [];
    this.pendingPayments = [];
    this.pendingRows.set(0);
    this.step.set('select');
  }

  // Leaving the preview with rows to save or duplicates to review asks first.
  canDeactivate(): boolean | Observable<boolean> {
    const pending = this.pendingRows();
    const duplicates = this.duplicates();

    if (pending === 0 && duplicates === 0) {
      return true;
    }

    const modalId = this.modal.open({
      title: pending > 0 ? 'Salir sin guardar' : 'Salir con duplicados sin revisar',
      subtitle:
        pending > 0
          ? `Hay ${pending} filas pendientes de guardar.`
          : `Hay ${duplicates} filas duplicadas pendientes de revisar.`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
    });

    return this.modal.action$.pipe(
      filter((event) => event.id === modalId),
      take(1),
      map((event) => event.action === 'ok'),
    );
  }
}
