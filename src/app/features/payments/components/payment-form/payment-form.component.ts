import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { dateInput, parseDate } from '../../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CategoriesService } from '../../../categories/services/categories.service';
import { UNCATEGORIZED_ID } from '../../../categories/interfaces/category.interface';
import { PaymentFormData } from '../../interfaces/payment-form-data.interface';
import { PaymentStatus } from '../../interfaces/payment.interface';
import { PaymentService } from '../../services/payments.service';
import { Input } from '../../../../core/components/form/input/input.component';
import { Selector } from '../../../../core/components/form/selector/selector.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';

@Component({
  selector: 'app-payment-form',
  imports: [ReactiveFormsModule, Input, Selector, GridSelect],
  template: `
    <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" [formGroup]="form">
      <app-input id="payment-date" label="Fecha" placeholder="dd/mm/yyyy" formControlName="date" />
      <app-input
        id="payment-transaction-type"
        label="Tipo transacción"
        formControlName="transactionType"
      />
      <app-input id="payment-reference" label="Referencia" formControlName="referenceNumber" />
      <app-input id="payment-concept" label="Concepto" formControlName="concept" />
      <app-grid-select
        id="payment-category"
        label="Categoría"
        [options]="categories()"
        formControlName="category"
      />
      <app-grid-select id="payment-type" label="Tipo" [options]="types" formControlName="type" />
      <app-input id="payment-origin" label="Origen" formControlName="origin" />
      <app-input id="payment-destination" label="Destino" formControlName="destination" />
      <app-selector
        id="payment-status"
        label="Estado"
        [options]="statuses"
        formControlName="status"
      />
      <app-input id="payment-amount" label="Importe" formControlName="amount" />
      @if (submitted() && form.invalid) {
        <p class="text-sm sm:col-span-2 text-center text-red-600">
          Completa los datos obligatorios.
        </p>
      }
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
export class PaymentForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly paymentService = inject(PaymentService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  readonly types = TYPE_OPTIONS;
  readonly categories = this.categoriesService.options;

  readonly statuses: { id: PaymentStatus; label: string }[] = [
    { id: 'procesado', label: 'Procesado' },
    { id: 'error', label: 'Error' },
  ];

  data = input<PaymentFormData & { id?: string }>();
  readonly submitted = signal(false);

  private readonly validDate: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    return value === '' || parseDate(value) === null ? ['date'] : null;
  };

  readonly form = this.formBuilder.nonNullable.group({
    id: [''],
    date: [dateInput(new Date()), this.validDate],
    transactionType: [''],
    referenceNumber: [''],
    concept: [''],
    category: [UNCATEGORIZED_ID],
    type: [TYPE_OPTIONS[0]?.id ?? ''],
    origin: [''],
    destination: [''],
    status: ['procesado' as PaymentStatus],
    amount: [''],
  });

  constructor() {
    effect(() => {
      const data = this.data();

      if (data) {
        this.form.patchValue(data);
      }
    });

    if (this.modalId !== undefined) {
      this.modalService.guard(this.modalId, () => {
        this.submitted.set(true);
        return this.form.valid;
      });
    }

    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.save());
  }

  private save(): void {
    const { id, ...data } = this.form.getRawValue() as PaymentFormData & { id: string };

    if (id) {
      this.paymentService.updatePayment(id, data);
    }
  }
}
