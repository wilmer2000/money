import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CreditCard } from '../../interfaces/credit-card.interface';
import { CreditCardService } from '../../services/credit-card.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { Input } from '../../../../core/components/form/input/input.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';

@Component({
  selector: 'app-credit-card-batch-edit',
  imports: [ReactiveFormsModule, Input, GridSelect],
  template: `
    <form class="flex flex-col gap-4" [formGroup]="form">
      <app-input
        id="credit-card-batch-description"
        label="Descripción"
        formControlName="description"
      />
      <app-grid-select
        id="credit-card-batch-category"
        label="Categoría"
        placeholder="Conservar"
        [options]="categories()"
        formControlName="category"
      />
      <app-grid-select
        id="credit-card-batch-type"
        label="Tipo"
        placeholder="Conservar"
        [options]="types"
        formControlName="type"
      />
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

  data = input<{
    ids: string[];
    apply?: (ids: string[], patch: Partial<CreditCard>) => void;
  }>();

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

    const apply = this.data()?.apply;

    if (apply) {
      apply(ids, patch);
      return;
    }

    this.creditCardService.editSelected(ids, patch);
  }
}
