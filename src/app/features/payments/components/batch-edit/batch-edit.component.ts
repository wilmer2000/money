import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CategoriesService } from '../../../categories/services/categories.service';
import { Payment, PaymentStatus } from '../../interfaces/payment.interface';
import { PaymentService } from '../../services/payments.service';

@Component({
  selector: 'app-payment-batch-edit',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" [formGroup]="form">
      <label class="block">
        <span class="label">Tipo transacción</span>
        <input type="text" formControlName="transactionType" class="input" />
      </label>
      <label class="block">
        <span class="label">Concepto</span>
        <input type="text" formControlName="concept" class="input" />
      </label>
      <label class="block">
        <span class="label">Categoría</span>
        <select formControlName="category" class="select">
          <option value="">Conservar</option>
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
          <option value="">Conservar</option>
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
          <option value="">Conservar</option>
          @for (status of statuses; track status.id) {
            <option [value]="status.id">{{ status.label }}</option>
          }
        </select>
      </label>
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

  data = input<{ ids: string[] }>();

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

    this.paymentService.editSelected(ids, patch);
  }
}
