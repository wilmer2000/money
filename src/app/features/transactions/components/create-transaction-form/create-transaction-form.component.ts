import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { dateInput, parseDate } from '../../../../core/utils/date.util';
import { parseAmount } from '../../../../core/utils/amount.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { Type } from '../../../../shared/enums/type.enum';
import { UNCATEGORIZED_ID } from '../../../categories/interfaces/category.interface';
import { TransactionFormData } from '../../interfaces/transaction-form-data.interface';
import { TransactionsService } from '../../services/transactions.service';

const TYPES = TYPE_OPTIONS.filter(({ id }) => id === Type.Income || id === Type.Expense);
const AMOUNT = /^\d+(\.\d{1,2})?$/;

@Component({
  selector: 'app-create-transaction-form',
  imports: [ReactiveFormsModule],
  template: `
    <form class="flex flex-col gap-4" [formGroup]="form">
      <label>
        <span class="label">Fecha</span>
        <input type="text" formControlName="date" placeholder="dd/mm/yyyy" class="input" />
      </label>
      <label>
        <span class="label">Tipo</span>
        <select formControlName="type" class="select">
          @for (type of types; track type.id) {
            <option [value]="type.id">{{ type.icon }} {{ type.label }}</option>
          }
        </select>
      </label>
      <label>
        <span class="label">Importe</span>
        <input
          type="text"
          inputmode="decimal"
          formControlName="amount"
          placeholder="0"
          class="input"
        />
      </label>
      <label>
        <span class="label">Concepto</span>
        <textarea
          formControlName="concept"
          rows="3"
          placeholder="Opcional"
          class="input resize-none"
        ></textarea>
      </label>
      @if (submitted() && form.invalid) {
        <p class="text-sm text-center text-red-600">Completa los datos obligatorios.</p>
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
export class CreateTransactionForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly transactionsService = inject(TransactionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  readonly types = TYPES;
  readonly submitted = signal(false);

  private readonly validDate: ValidatorFn = (control) =>
    parseDate(control.value) ? null : ['date'];

  private readonly validAmount: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    return AMOUNT.test(value) && Number(value) > 0 ? null : ['amount'];
  };

  readonly form = this.formBuilder.nonNullable.group({
    date: [dateInput(new Date()), this.validDate],
    type: [Type.Income, Validators.required],
    amount: ['', this.validAmount],
    concept: [''],
  });

  constructor() {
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
    const { date, type, amount, concept } = this.form.getRawValue() as {
      date: string;
      type: Type;
      amount: string;
      concept: string;
    };
    const value = parseAmount(amount);
    const expense = type === Type.Expense;
    const signed = expense ? -value : value;
    const data: TransactionFormData = {
      date,
      reference: '',
      concept: concept.trim(),
      description: '',
      debit: expense ? String(signed) : '0',
      credit: expense ? '0' : String(signed),
      balance: String((this.transactionsService.transactions()[0]?.balance ?? 0) + signed),
      category: UNCATEGORIZED_ID,
      type,
    };

    this.transactionsService.addTransaction(data);
  }
}
