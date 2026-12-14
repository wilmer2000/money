import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CategoriesService } from '../../../categories/services/categories.service';
import { Payment, PaymentStatus } from '../../interfaces/payment.interface';
import { PaymentService } from '../../services/payments.service';
import { Input } from '../../../../core/components/form/input/input.component';
import { Selector } from '../../../../core/components/form/selector/selector.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';

@Component({
  selector: 'app-payment-batch-edit',
  imports: [ReactiveFormsModule, Input, Selector, GridSelect],
  template: `
    <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" [formGroup]="form">
      <app-input
        id="payment-batch-transaction-type"
        label="Tipo transacción"
        formControlName="transactionType"
      />
      <app-input id="payment-batch-concept" label="Concepto" formControlName="concept" />
      <app-grid-select
        id="payment-batch-category"
        label="Categoría"
        placeholder="Conservar"
        [options]="categories()"
        formControlName="category"
      />
      <app-grid-select
        id="payment-batch-type"
        label="Tipo"
        placeholder="Conservar"
        [options]="types"
        formControlName="type"
      />
      <app-input id="payment-batch-origin" label="Origen" formControlName="origin" />
      <app-input id="payment-batch-destination" label="Destino" formControlName="destination" />
      <app-selector
        id="payment-batch-status"
        label="Estado"
        placeholder="Conservar"
        [options]="statuses"
        formControlName="status"
      />
      <p class="sm:col-span-2 text-sm text-text-muted">
        Los campos vacíos conservan el valor actual.
      </p>
    </form>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentBatchEdit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly paymentService = inject(PaymentService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<{ ids: string[]; apply?: (ids: string[], patch: Partial<Payment>) => void }>();

  readonly types = TYPE_OPTIONS;
  readonly categories = this.categoriesService.options;

  readonly statuses: { id: PaymentStatus; label: string }[] = [
    { id: 'procesado', label: 'Procesado' },
    { id: 'error', label: 'Error' },
  ];

  readonly form = this.formBuilder.nonNullable.group({
    transactionType: [''],
    concept: [''],
    category: [''],
    type: [''],
    origin: [''],
    destination: [''],
    status: [''],
  });

  constructor() {
    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.applyPatch());
  }

  private applyPatch(): void {
    const ids = this.data()?.ids ?? [];

    if (ids.length === 0) {
      return;
    }

    const patch = Object.fromEntries(
      Object.entries(this.form.getRawValue()).filter(
        ([, value]) => value !== null && value.trim() !== '',
      ),
    ) as Partial<Payment>;

    if (Object.keys(patch).length === 0) {
      return;
    }

    const apply = this.data()?.apply;

    if (apply) {
      apply(ids, patch);
      return;
    }

    this.paymentService.editSelected(ids, patch);
  }
}
