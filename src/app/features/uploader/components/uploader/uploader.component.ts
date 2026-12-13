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
import { ReviewHeader } from '../../../../shared/components/review-header/review-header.component';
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
    ReviewHeader,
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

  readonly pendingTransactions = signal<Transaction[]>([]);
  readonly pendingCreditCards = signal<CreditCard[]>([]);
  readonly pendingPayments = signal<Payment[]>([]);

  step = signal<UploadStep>('select');
  saving = signal(false);
  duplicateIds = signal<ReadonlySet<unknown>>(new Set());
  reviewedIds = signal<ReadonlySet<string>>(new Set());
  pendingRows = computed(
    () =>
      this.pendingTransactions().length +
      this.pendingCreditCards().length +
      this.pendingPayments().length,
  );
  private readonly currentRows = computed<(Transaction | CreditCard | Payment)[]>(() => {
    switch (this.step()) {
      case 'transactions':
        return this.pendingTransactions();
      case 'credit-card':
        return this.pendingCreditCards();
      case 'payments':
        return this.pendingPayments();
      default:
        return [];
    }
  });
  // Only unreviewed duplicates block saving: repeated amounts can be legitimate.
  unreviewed = computed(() => {
    const ids = this.duplicateIds();
    const reviewed = this.reviewedIds();

    return this.currentRows().filter((row) => ids.has(row.id) && !reviewed.has(row.id)).length;
  });

  toggleReviewed(id: string): void {
    const reviewed = new Set(this.reviewedIds());

    if (reviewed.has(id)) {
      reviewed.delete(id);
    } else {
      reviewed.add(id);
    }

    this.reviewedIds.set(reviewed);
  }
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

  possibleErrors = computed(() => this.currentRows().filter((row) => !row.category).length);

  cards = computed(() => [
    { label: 'Procesados', value: this.pendingRows() },
    {
      label: 'Duplicados sin revisar',
      value: this.unreviewed(),
      danger: this.unreviewed() > 0,
    },
    {
      label: 'Registros sin reglas aplicadas',
      value: this.possibleErrors(),
      danger: this.possibleErrors() > 0,
    },
  ]);

  // Parses the file and shows its rows; nothing reaches the repository until save().
  selectFile({ file, step }: { file: File; step: ImportStep }): void {
    if (step === 'transactions') {
      this.transactionsService.preview(file).subscribe({
        next: ({ rows, duplicates }) => {
          this.pendingTransactions.set(rows);
          this.pendingCreditCards.set([]);
          this.pendingPayments.set([]);
          this.showRows(duplicates, 'transactions');
        },
        error: (error: unknown) => this.showParseError(error),
      });
      return;
    }

    if (step === 'payments') {
      this.paymentService.preview(file).subscribe({
        next: ({ rows, duplicates }) => {
          this.pendingPayments.set(rows);
          this.pendingTransactions.set([]);
          this.pendingCreditCards.set([]);
          this.showRows(duplicates, 'payments');
        },
        error: (error: unknown) => this.showParseError(error),
      });
      return;
    }

    this.creditCardService.preview(file).subscribe({
      next: ({ rows, duplicates }) => {
        this.pendingCreditCards.set(rows);
        this.pendingTransactions.set([]);
        this.pendingPayments.set([]);
        this.showRows(duplicates, 'credit-card');
      },
      error: (error: unknown) => this.showParseError(error),
    });
  }

  private showRows(duplicates: { id: string }[], step: ImportStep): void {
    this.duplicateIds.set(new Set(duplicates.map((row) => row.id)));
    this.reviewedIds.set(new Set());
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

  // Saves exactly what the table shows, including the edits made while reviewing.
  async save(): Promise<void> {
    if (this.pendingRows() === 0 || this.unreviewed() > 0 || this.saving()) {
      return;
    }

    this.saving.set(true);

    try {
      if (this.step() === 'transactions') {
        await this.transactionsService.save(this.pendingTransactions());
      } else if (this.step() === 'credit-card') {
        await this.creditCardService.save(this.pendingCreditCards());
      } else if (this.step() === 'payments') {
        await this.paymentService.save(this.pendingPayments());
      }

      this.back();
    } finally {
      this.saving.set(false);
    }
  }

  back(): void {
    this.pendingTransactions.set([]);
    this.pendingCreditCards.set([]);
    this.pendingPayments.set([]);
    this.duplicateIds.set(new Set());
    this.reviewedIds.set(new Set());
    this.step.set('select');
  }

  // Leaving the preview with rows to save asks first.
  canDeactivate(): boolean | Observable<boolean> {
    const pending = this.pendingRows();

    if (pending === 0) {
      return true;
    }

    const modalId = this.modal.open({
      title: 'Salir sin guardar',
      subtitle: `Hay ${pending} filas pendientes de guardar.`,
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
