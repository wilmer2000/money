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
import { Input } from '../../../../core/components/form/input/input.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';
import { TextArea } from '../../../../core/components/form/text-area/text-area.component';

const TYPES = TYPE_OPTIONS.filter(({ id }) => id === Type.Income || id === Type.Expense);
const AMOUNT = /^\d+(\.\d{1,2})?$/;

@Component({
  selector: 'app-create-transaction-form',
  imports: [ReactiveFormsModule, Input, GridSelect, TextArea],
  template: `
    <form class="flex flex-col gap-4" [formGroup]="form">
      <app-input
        id="create-transaction-date"
        label="Fecha"
        placeholder="dd/mm/yyyy"
        formControlName="date"
      />
      <app-grid-select
        id="create-transaction-type"
        label="Tipo"
        [options]="types"
        formControlName="type"
      />
      <app-input
        id="create-transaction-amount"
        label="Importe"
        placeholder="0"
        inputmode="decimal"
        formControlName="amount"
      />
      <app-text-area
        id="create-transaction-concept"
        label="Concepto"
        placeholder="Opcional"
        [rows]="3"
        formControlName="concept"
      />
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
