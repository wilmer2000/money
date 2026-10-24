import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { CATEGORY_OPTIONS } from '../../../../shared/constants/category.constants';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { Transaction } from '../../interfaces/transaction.interface';
import { TransactionsService } from '../../services/transactions.service';

export interface BatchEditData {
  ids: string[];
  fields?: Partial<Transaction>;
}

@Component({
  selector: 'app-batch-edit',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid grid-cols-1 sm:grid-cols-2 gap-4" [formGroup]="form">
      <label class="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Concepto
        <input
          type="text"
          formControlName="concept"
          class="h-10 px-3 rounded-md border border-gray-300 text-sm font-normal text-gray-900 focus:border-blue-500 focus:outline-none"
        />
      </label>
      <label class="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Categoría
        <select
          formControlName="category"
          class="h-10 px-3 rounded-md border border-gray-300 text-sm font-normal text-gray-900 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Conservar</option>
          @for (category of categories; track category.id) {
            <option [value]="category.id">{{ category.label }}</option>
          }
        </select>
      </label>
      <label class="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Tipo
        <select
          formControlName="type"
          class="h-10 px-3 rounded-md border border-gray-300 text-sm font-normal text-gray-900 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Conservar</option>
          @for (type of types; track type.id) {
            <option [value]="type.id">{{ type.label }}</option>
          }
        </select>
      </label>
      <label class="flex flex-col gap-1 text-sm font-medium text-gray-700">
        Descripción
        <input
          type="text"
          formControlName="description"
          class="h-10 px-3 rounded-md border border-gray-300 text-sm font-normal text-gray-900 focus:border-blue-500 focus:outline-none"
        />
      </label>
      <p class="sm:col-span-2 text-sm text-gray-500">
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
export class BatchEdit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly transactionsService = inject(TransactionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<BatchEditData>();

  readonly types = TYPE_OPTIONS;
  readonly categories = CATEGORY_OPTIONS;

  readonly form = this.formBuilder.nonNullable.group({
    concept: [''],
    category: [''],
    type: [''],
    description: [''],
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
    ) as Partial<Transaction>;

    if (Object.keys(patch).length === 0) {
      return;
    }

    this.transactionsService.editSelected(ids, patch);
  }
}
