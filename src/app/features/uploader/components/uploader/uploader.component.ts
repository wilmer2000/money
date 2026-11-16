import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Observable, filter, map, take } from 'rxjs';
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
import { ImportWizard, ImportStep } from '../import-wizard/import-wizard.component';
import { UploaderHeader } from '../uploader-header/uploader-header.component';
import { NgTemplateOutlet } from '@angular/common';
import { Container } from '../../../../shared/components/container/container.component';

type UploadStep = 'select' | ImportStep;

@Component({
  selector: 'app-uploader',
  templateUrl: './uploader.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [
    TransactionsWizard,
    CreditCardWizard,
    PaymentsWizard,
    ImportWizard,
    UploaderHeader,
    NgTemplateOutlet,
    Container,
  ],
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

  previewTransactions: Transaction[] = [];
  previewCreditCards: CreditCard[] = [];
  previewPayments: Payment[] = [];

  step = signal<UploadStep>('select');
  pendingRows = signal(0);
  saving = signal(false);
  staged = signal(false);
  duplicates = signal(0);
  duplicateIds = signal<ReadonlySet<unknown>>(new Set());
  title = computed(() => {
    const step = this.step();

    switch (step) {
      case 'select':
        return 'Importar';
      case 'transactions':
        return 'Transacciones';
      case 'credit-card':
        return 'Tarjeta de crédito';
      case 'payments':
        return 'Pagos';
    }
  });

  possibleErrors = computed(() => {
    switch (this.step()) {
      case 'transactions':
        return this.pendingTransactions.filter((row) => !row.category).length;
      case 'credit-card':
        return this.pendingCreditCards.filter((row) => !row.category).length;
      case 'payments':
        return this.pendingPayments.filter((row) => !row.category).length;
      default:
        return 0;
    }
  });

  // Parses the file and shows its rows as a preview; nothing is stored yet.
  selectFile({ file, step }: { file: File; step: ImportStep }): void {
    if (step === 'transactions') {
      this.transactionsService.preview(file).subscribe({
        next: ({ rows, fresh, duplicates }) => {
          this.previewTransactions = rows;
          this.pendingTransactions = fresh;
          this.previewCreditCards = [];
          this.pendingCreditCards = [];
          this.previewPayments = [];
          this.pendingPayments = [];
          this.showRows(fresh.length, duplicates, 'transactions');
        },
        error: (error: unknown) => this.showParseError(error),
      });
      return;
    }

    if (step === 'payments') {
      this.paymentService.preview(file).subscribe({
        next: ({ rows, fresh, duplicates }) => {
          this.previewPayments = rows;
          this.pendingPayments = fresh;
          this.previewTransactions = [];
          this.pendingTransactions = [];
          this.previewCreditCards = [];
          this.pendingCreditCards = [];
          this.showRows(fresh.length, duplicates, 'payments');
        },
        error: (error: unknown) => this.showParseError(error),
      });
      return;
    }

    this.creditCardService.preview(file).subscribe({
      next: ({ rows, fresh, duplicates }) => {
        this.previewCreditCards = rows;
        this.pendingCreditCards = fresh;
        this.previewTransactions = [];
        this.pendingTransactions = [];
        this.previewPayments = [];
        this.pendingPayments = [];
        this.showRows(fresh.length, duplicates, 'credit-card');
      },
      error: (error: unknown) => this.showParseError(error),
    });
  }

  private showRows(pending: number, duplicates: { id: string }[], step: ImportStep): void {
    this.pendingRows.set(pending);
    this.duplicates.set(duplicates.length);
    this.duplicateIds.set(new Set(duplicates.map((row) => row.id)));
    this.staged.set(false);
    this.step.set(step);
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

  // First call stages the rows (preview keeps showing them); the second saves.
  async save(): Promise<void> {
    if (this.pendingRows() === 0 || this.saving()) {
      return;
    }

    if (!this.staged()) {
      this.staged.set(true);
      return;
    }

    this.saving.set(true);

    try {
      if (this.step() === 'transactions') {
        await this.transactionsService.save(this.pendingTransactions);
      } else if (this.step() === 'credit-card') {
        await this.creditCardService.save(this.pendingCreditCards);
      } else if (this.step() === 'payments') {
        await this.paymentService.save(this.pendingPayments);
      }

      this.back();
    } finally {
      this.saving.set(false);
    }
  }

  back(): void {
    this.pendingTransactions = [];
    this.pendingCreditCards = [];
    this.pendingPayments = [];
    this.previewTransactions = [];
    this.previewCreditCards = [];
    this.previewPayments = [];
    this.pendingRows.set(0);
    this.duplicates.set(0);
    this.duplicateIds.set(new Set());
    this.staged.set(false);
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
