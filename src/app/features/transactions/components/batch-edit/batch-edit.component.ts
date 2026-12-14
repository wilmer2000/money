import { ChangeDetectionStrategy, Component, DestroyRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { Transaction } from '../../interfaces/transaction.interface';
import { BatchEditData } from '../../interfaces/batch-edit-data.interface';
import { TransactionsService } from '../../services/transactions.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { Input } from '../../../../core/components/form/input/input.component';
import { GridSelect } from '../../../../core/components/form/grid-select/grid-select.component';

@Component({
  selector: 'app-batch-edit',
  imports: [ReactiveFormsModule, Input, GridSelect],
  templateUrl: './batch-edit.component.html',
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
  private readonly categoriesService = inject(CategoriesService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<BatchEditData>();

  readonly types = TYPE_OPTIONS;
  readonly categories = this.categoriesService.options;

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

    const apply = this.data()?.apply;

    if (apply) {
      apply(ids, patch);
      return;
    }

    this.transactionsService.editSelected(ids, patch);
  }
}
