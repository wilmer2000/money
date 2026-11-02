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
import { dateTime } from '../../../../core/utils/date.util';
import { CATEGORY_OPTIONS } from '../../../../shared/constants/category.constants';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CategoryLabelPipe } from '../../../../shared/pipes/category-label.pipe';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';

const CATEGORY_LABELS = new Map(CATEGORY_OPTIONS.map((option) => [option.id, option.label]));
const TYPE_LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

const FILTER_CONFIG: Filter[] = [
  {
    id: 'category',
    title: 'Categoria',
    options: [{ id: 'all', label: 'Todas' }, { id: 'none', label: 'Vacío' }, ...CATEGORY_OPTIONS],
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
];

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
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = viewChild(RecordsTable);

  transactions = this.transactionsService.transactions;
  filtersConfig = FILTER_CONFIG;

  searchValue = (transaction: Record<string, any>, column: string): string => {
    const value = String(transaction[column] ?? '');

    if (column === 'category') {
      return `${CATEGORY_LABELS.get(transaction['category']) ?? ''} ${value}`;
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
        return CATEGORY_LABELS.get(transaction['category']) ?? '';
      case 'type':
        return TYPE_LABELS.get(transaction['type']) ?? '';
      default:
        return typeof transaction[key] === 'number'
          ? transaction[key]
          : String(transaction[key] ?? '');
    }
  };

  openEdit({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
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
    { key: 'category', label: 'Categoría', pipe: new CategoryLabelPipe() },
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
