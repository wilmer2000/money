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
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { parseAmount } from '../../../../core/utils/amount.util';
import { dateInput, parseDate } from '../../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TransactionFormData } from '../../interfaces/transaction-form-data.interface';
import { TransactionsService } from '../../services/transactions.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { UNCATEGORIZED_ID } from '../../../categories/interfaces/category.interface';

@Component({
  selector: 'app-transaction-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" [formGroup]="form">
      <label class="block">
        <span class="label">Fecha</span>
        <input type="text" formControlName="date" placeholder="dd/mm/yyyy" class="input" />
      </label>
      <label class="block">
        <span class="label">Concepto</span>
        <input
          type="text"
          formControlName="concept"
          placeholder="Pago de visa 1234"
          class="input"
        />
      </label>
      <label class="block">
        <span class="label">Referencia</span>
        <input type="text" formControlName="reference" placeholder="1234" class="input" />
      </label>
      <label class="block">
        <span class="label">Descripción</span>
        <input type="text" formControlName="description" placeholder="Pago de visa" class="input" />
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
        <span class="label">Amount</span>
        <input type="text" formControlName="amount" placeholder="1.234,56" class="input" />
      </label>
      <label class="block">
        <span class="label">Direction</span>
        <select formControlName="direction" class="select">
          <option value="debit">Expense</option>
          <option value="credit">Income</option>
        </select>
      </label>
      <p class="text-sm sm:col-span-2 text-center text-text-muted">Saldo: {{ balance() }}</p>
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
export class TransactionForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly transactionsService = inject(TransactionsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  readonly types = TYPE_OPTIONS;
  readonly categories = this.categoriesService.options;

  data = input<TransactionFormData & { id?: string }>();
  readonly submitted = signal(false);

  private readonly validDate: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    return value === '' || parseDate(value) === null ? ['date'] : null;
  };

  readonly form = this.formBuilder.nonNullable.group({
    id: [''],
    date: [dateInput(new Date()), this.validDate],
    reference: [''],
    concept: [''],
    description: [''],
    category: [UNCATEGORIZED_ID, Validators.required],
    type: [TYPE_OPTIONS[0]?.id ?? '', Validators.required],
    amount: ['', Validators.pattern(/^-?\d+(\.\d{1,2})?$/)],
    direction: ['debit', Validators.required],
  });

  balance(): number {
    const { amount, direction } = this.form.getRawValue();
    const value = parseAmount(amount);
    return direction === 'credit' ? -value : value;
  }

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
    const { id, ...data } = this.form.getRawValue() as TransactionFormData & { id: string };

    if (id) {
      this.transactionsService.updateTransaction(id, data);
      return;
    }

    this.transactionsService.addTransaction(data);
  }
}
