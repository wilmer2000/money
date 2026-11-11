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

@Component({
  selector: 'app-payment-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" [formGroup]="form">
      <label class="block">
        <span class="label">Fecha</span>
        <input type="text" formControlName="date" placeholder="dd/mm/yyyy" class="input" />
      </label>
      <label class="block">
        <span class="label">Tipo transacción</span>
        <input type="text" formControlName="transactionType" class="input" />
      </label>
      <label class="block">
        <span class="label">Referencia</span>
        <input type="text" formControlName="referenceNumber" class="input" />
      </label>
      <label class="block">
        <span class="label">Concepto</span>
        <input type="text" formControlName="concept" class="input" />
      </label>
      <label class="block">
        <span class="label">Categoría</span>
        <select formControlName="category" class="select">
          @for (option of categories(); track option.id) {
            <option [value]="option.id">
              {{ option.icon ? option.icon + ' ' : '' }}{{ option.label }}
            </option>
          }
        </select>
      </label>
      <label class="block">
        <span class="label">Tipo</span>
        <select formControlName="type" class="select">
          @for (type of types; track type.id) {
            <option [value]="type.id">
              {{ type.icon ? type.icon + ' ' : '' }}{{ type.label }}
            </option>
          }
        </select>
      </label>
      <label class="block">
        <span class="label">Origen</span>
        <input type="text" formControlName="origin" class="input" />
      </label>
      <label class="block">
        <span class="label">Destino</span>
        <input type="text" formControlName="destination" class="input" />
      </label>
      <label class="block">
        <span class="label">Estado</span>
        <select formControlName="status" class="select">
          @for (status of statuses; track status.id) {
            <option [value]="status.id">{{ status.label }}</option>
          }
        </select>
      </label>
      <label class="block">
        <span class="label">Importe</span>
        <input type="text" formControlName="amount" class="input" />
      </label>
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
