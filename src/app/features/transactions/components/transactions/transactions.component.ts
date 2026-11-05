import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { TransactionsService } from '../../services/transactions.service';
import { TableColumn } from '../../../../core/components/table/table.component';
import { RecordsTable } from '../../../../shared/components/records-table/records-table.component';
import { ModalService } from '../../../../core/services/modal.service';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { BatchEdit } from '../batch-edit/batch-edit.component';
import { TransactionForm } from '../transaction-form/transaction-form.component';
import { Transaction } from '../../interfaces/transaction.interface';
import { TransactionFormData } from '../../interfaces/transaction-form-data.interface';
import { dateInput, dateTime } from '../../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';

const TYPE_LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

@Component({
  selector: 'app-transactions',
  imports: [RecordsTable],
  templateUrl: './transactions.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Transactions {
  private readonly transactionsService = inject(TransactionsService);
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = viewChild(RecordsTable);

  transactions = this.transactionsService.transactions;
  rows = computed(() =>
    this.transactions().map((transaction) => ({
      ...transaction,
      categoryName: this.categories.name(transaction.category),
    })),
  );
  filtersConfig = computed<Filter[]>(() => [
    {
      id: 'category',
      title: 'Categoria',
      options: [
        { id: 'all', label: 'Todas' },
        { id: 'none', label: 'Vacío' },
        ...this.categories
          .categories()
          .map((category) => ({ id: category.id, label: category.name })),
      ],
      type: 'multi',
    },
    {
      id: 'type',
      title: 'Tipos',
      options: [{ id: 'all', label: 'Todas' }, { id: 'none', label: 'Vacío' }, ...TYPE_OPTIONS],
      type: 'single',
    },
    { id: 'date', title: '', options: [], type: 'date-range' },
    {
      id: 'search-column',
      options: [
        { id: 'concept', label: 'Concepto' },
        { id: 'reference', label: 'Referencia' },
        { id: 'description', label: 'Descripción' },
        { id: 'category', label: 'Categoría' },
        { id: 'type', label: 'Tipo' },
      ],
      type: 'search-selection',
    },
    { id: 'search-text', options: [], type: 'search' },
  ]);

  searchValue = (transaction: Record<string, any>, column: string): string => {
    const value = String(transaction[column] ?? '');

    if (column === 'category') {
      return `${transaction['categoryName'] ?? ''} ${value}`;
    }

    if (column === 'type') {
      return `${TYPE_LABELS.get(transaction['type']) ?? ''} ${value}`;
    }

    return value;
  };

  sortValue = (transaction: Record<string, any>, key: string): string | number => {
    switch (key) {
      case 'date':
        return dateTime(transaction['date']);
      case 'category':
        return transaction['categoryName'] ?? '';
      case 'type':
        return TYPE_LABELS.get(transaction['type']) ?? '';
      default:
        return typeof transaction[key] === 'number'
          ? transaction[key]
          : String(transaction[key] ?? '');
    }
  };

  openEdit({ ids }: { ids: string[] }): void {
    const [id] = ids;
    const transaction =
      ids.length === 1 ? this.transactions().find((item) => item.id === id) : undefined;

    const modalId = transaction
      ? this.modal.open({
          title: 'Editar transacción',
          type: 'info',
          buttons: { okButton: true, closeButton: true },
          component: TransactionForm,
          data: this.formData(transaction),
        })
      : this.modal.open({
          title: 'Editar transacciones',
          subtitle: `${ids.length} transacciones seleccionadas`,
          type: 'info',
          buttons: { okButton: true, closeButton: true },
          component: BatchEdit,
          data: { ids },
        });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.records()?.clearSelection());
  }

  private formData(transaction: Transaction): TransactionFormData & { id: string } {
    const amount = transaction.debit || transaction.credit;

    return {
      id: transaction.id,
      date: dateInput(transaction.date),
      reference: transaction.reference,
      concept: transaction.concept,
      description: transaction.description,
      amount: String(amount),
      direction: transaction.debit ? 'debit' : 'credit',
      category: transaction.category,
      type: transaction.type,
    };
  }

  openRemove({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: 'Eliminar transacciones',
      subtitle: `${ids.length} transacciones se eliminarán de forma permanente.`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.transactionsService.removeSelected(ids);
        this.records()?.clearSelection();
      });
  }

  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'reference', label: 'Referencia' },
    { key: 'concept', label: 'Concepto' },
    { key: 'categoryName', label: 'Categoría' },
    { key: 'type', label: 'Tipo', pipe: new TypeLabelPipe() },
    {
      key: 'debit',
      label: 'Débito',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-red-600 font-medium',
    },
    {
      key: 'credit',
      label: 'Crédito',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-text-muted font-medium',
    },
    {
      key: 'balance',
      label: 'Saldos',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-gray-600 font-semibold',
    },
  ]);
}
