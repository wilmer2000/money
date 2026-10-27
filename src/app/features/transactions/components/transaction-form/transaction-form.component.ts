import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { parseAmount } from '../../../../core/utils/amount.util';
import { parseDate } from '../../../../core/utils/date.util';
import { CATEGORY_OPTIONS } from '../../../../shared/constants/category.constants';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { groupOptions } from '../../../../shared/utils/group-options';
import { TransactionFormData } from '../../interfaces/transaction-form-data.interface';
import { TransactionsService } from '../../services/transactions.service';

function currentDate(): string {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');

  return `${day}/${month}/${today.getFullYear()}`;
}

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
          @for (group of categoryGroups; track group.label) {
            <optgroup [label]="group.label">
              @for (category of group.options; track category.id) {
                <option [value]="category.id">{{ category.label }}</option>
              }
            </optgroup>
          }
        </select>
      </label>
      <label class="block">
        <span class="label">Tipo</span>
        <select formControlName="type" class="select">
          @for (type of types; track type.id) {
            <option [value]="type.id">{{ type.label }}</option>
          }
        </select>
      </label>
      <label class="block">
        <span class="label">Gasto</span>
        <input type="text" formControlName="debit" placeholder="1.234,56" class="input" />
      </label>
      <label class="block">
        <span class="label">Ingreso</span>
        <input type="text" formControlName="credit" placeholder="1.234,56" class="input" />
      </label>
      <p class="text-sm sm:col-span-2 text-center text-text-muted">Saldo: {{ balance() }}</p>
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  readonly types = TYPE_OPTIONS;
  readonly categoryGroups = groupOptions(CATEGORY_OPTIONS);

  data = input<TransactionFormData>();

  private readonly validDate: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    return value === '' || parseDate(value) === null ? ['date'] : null;
  };

  private readonly validAmount: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    return parseAmount(value) > 0 ? null : ['amount'];
  };

  private readonly validCredit: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    if (value === '') {
      return null;
    }
    return parseAmount(value) >= 0 && /\d/.test(value) ? null : ['amount'];
  };

  readonly form = this.formBuilder.nonNullable.group({
    date: [currentDate(), this.validDate],
    reference: ['', Validators.required],
    concept: ['', Validators.required],
    description: ['', Validators.required],
    category: [this.categoryGroups[0]?.options[0]?.id ?? '', Validators.required],
    type: [TYPE_OPTIONS[0]?.id ?? '', Validators.required],
    debit: ['', this.validAmount],
    credit: ['', this.validCredit],
  });

  balance(): number {
    const { debit, credit } = this.form.getRawValue();
    return parseAmount(debit) - parseAmount(credit);
  }

  constructor() {
    effect(() => {
      const data = this.data();

      if (data) {
        this.form.patchValue(data);
      }
    });

    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.save());
  }

  private save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalService.open({
        title: 'Nueva transacción',
        subtitle: 'Faltan datos obligatorios',
        type: 'warning',
        buttons: { okButton: true, closeButton: true },
        component: TransactionForm,
        data: this.form.getRawValue(),
      });
      return;
    }

    this.transactionsService.addTransaction(this.form.getRawValue() as TransactionFormData);
  }
}
