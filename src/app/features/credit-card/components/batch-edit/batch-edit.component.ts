import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CreditCard } from '../../interfaces/credit-card.interface';
import { CreditCardService } from '../../services/credit-card.service';
import { CategoriesService } from '../../../categories/services/categories.service';

@Component({
  selector: 'app-credit-card-batch-edit',
  imports: [ReactiveFormsModule],
  template: `
    <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" [formGroup]="form">
      <label class="block">
        <span class="label">Descripción</span>
        <input type="text" formControlName="description" class="input" />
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
export class CreditCardBatchEdit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<{ ids: string[] }>();

  readonly types = TYPE_OPTIONS;
  readonly categories = this.categoriesService.options;

  readonly form = this.formBuilder.nonNullable.group({
    description: [''],
    category: [''],
    type: [''],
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
    ) as Partial<CreditCard>;

    if (Object.keys(patch).length === 0) {
      return;
    }

    this.creditCardService.editSelected(ids, patch);
  }
}
