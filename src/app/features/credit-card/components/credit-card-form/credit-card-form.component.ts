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
import { dateInput, parseDate } from '../../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CreditCardFormData } from '../../interfaces/credit-card-form-data.interface';
import { CreditCardService } from '../../services/credit-card.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { UNCATEGORIZED_ID } from '../../../categories/interfaces/category.interface';
import { Input } from '../../../../core/components/form/input/input.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';

@Component({
  selector: 'app-credit-card-form',
  imports: [ReactiveFormsModule, Input, GridSelect],
  template: `
    <form class="flex flex-col gap-4" [formGroup]="form">
      <app-input
        id="credit-card-date"
        label="Fecha"
        placeholder="dd/mm/yyyy"
        formControlName="date"
      />
      <app-input id="credit-card-number" label="Tarjeta" formControlName="cardNumber" />
      <app-input
        id="credit-card-authorization"
        label="Autorización"
        formControlName="authorizationNumber"
      />
      <app-input id="credit-card-description" label="Descripción" formControlName="description" />
      <app-input
        id="credit-card-original-amount"
        label="Importe original"
        formControlName="originalAmount"
      />
      <app-input id="credit-card-amount-uyu" label="Pesos" formControlName="amountUyu" />
      <app-input id="credit-card-amount-usd" label="Dólares" formControlName="amountUsd" />
      <app-grid-select
        id="credit-card-category"
        label="Categoría"
        [options]="categories()"
        formControlName="category"
      />
      <app-grid-select
        id="credit-card-type"
        label="Tipo"
        [options]="types"
        formControlName="type"
      />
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
export class CreditCardForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  readonly types = TYPE_OPTIONS;
  readonly categories = this.categoriesService.options;

  data = input<CreditCardFormData & { id?: string }>();
  readonly submitted = signal(false);

  private readonly validDate: ValidatorFn = (control) => {
    const value = String(control.value ?? '').trim();
    return value === '' || parseDate(value) === null ? ['date'] : null;
  };

  readonly form = this.formBuilder.nonNullable.group({
    id: [''],
    date: [dateInput(new Date()), this.validDate],
    cardNumber: [''],
    authorizationNumber: [''],
    description: [''],
    originalAmount: ['', Validators.pattern(/^-?\d+(\.\d{1,2})?$/)],
    amountUyu: ['', Validators.pattern(/^-?\d+(\.\d{1,2})?$/)],
    amountUsd: ['', Validators.pattern(/^-?\d+(\.\d{1,2})?$/)],
    category: [UNCATEGORIZED_ID, Validators.required],
    type: [TYPE_OPTIONS[0]?.id ?? '', Validators.required],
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
    const { id, ...data } = this.form.getRawValue() as CreditCardFormData & { id: string };

    if (id) {
      this.creditCardService.updateCreditCard(id, data);
    }
  }
}
