import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { TransactionsUploaderComponent } from '../transactions-uploader/transactions-uploader.component';
import { TransactionsService } from '../../services/transactions.service';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { ModalService } from '../../../../core/services/modal.service';
import { Filters } from '../../../../core/components/filters/filters.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { BatchEdit } from '../batch-edit/batch-edit.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { Transaction } from '../../interfaces/transaction.interface';
import { SearchColumn } from '../../types/search-column.type';
import { duplicateKey } from '../../utils/duplicates.util';
import { CATEGORY_OPTIONS } from '../../../../shared/constants/category.constants';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { CategoryLabelPipe } from '../../../../shared/pipes/category-label.pipe';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';

const CATEGORY_LABELS = new Map(CATEGORY_OPTIONS.map((option) => [option.id, option.label]));
const TYPE_LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

const FILTER_CONFIG: Filter[] = [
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
  selector: 'app-upload',
  template: `
    <section class="flex flex-col h-full gap-4">
      <h1 class="text-xl font-semibold text-primary">Upload</h1>

      <div class="card flex flex-col gap-4 p-6">
        <div class="flex gap-4 items-end justify-between">
          <div class="flex flex-col sm:flex-row sm:items-center gap-3">
            <app-filters [filters]="filtersConfig()" (selectionChange)="setSelection($event)" />
          </div>
          <app-transactions-uploader />
        </div>
        @if (duplicateRows()) {
          <p class="text-sm text-text-muted">Misma fecha, referencia, débito, crédito y saldo.</p>
        }
        <app-table-pager
          [columns]="columns()"
          [rows]="rows()"
          [size]="10"
          [selectable]="true"
          [removable]="true"
          rowKey="id"
          [sortKey]="sortKey()"
          [sortDirection]="sortDirection()"
          (sortChange)="setSort($event)"
          (editFields)="openEdit($event)"
          (remove)="openRemove($event)"
        />
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [TransactionsUploaderComponent, TablePager, Filters],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Upload {
  private readonly transactionsService = inject(TransactionsService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tablePager = viewChild(TablePager);
  private readonly duplicateGroups = this.transactionsService.duplicates;

  transactions = this.transactionsService.transactions;

  searchColumn = signal<SearchColumn>('concept');
  searchText = signal('');
  dateRange = signal({ from: '', to: '' });
  filtersConfig = signal<Filter[]>(FILTER_CONFIG);
  sortKey = signal('date');
  sortDirection = signal<'asc' | 'desc'>('desc');

  filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const key = this.sortKey();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const { from, to } = this.dateRange();
    const rows = this.transactions()
      .filter((transaction) => {
        const day = dateOnly(transaction.date);

        return (from === '' || day >= from) && (to === '' || day <= to);
      })
      .sort((a, b) => direction * this.compare(a, b, key));

    return term === ''
      ? rows
      : rows.filter((transaction) => this.searchValue(transaction, column).includes(term));
  });

  // Every duplicate row carries its group position ("2/3") so the table shows
  // which rows match each other.
  rows = computed(() => {
    const groups = new Map(
      this.duplicateGroups().map((group, index) => [
        group.key,
        `${index + 1}/${group.rows.length}`,
      ]),
    );

    return this.filtered()
      .filter((transaction) => groups.has(duplicateKey(transaction)))
      .map((transaction) => ({
        ...transaction,
        group: groups.get(duplicateKey(transaction)) ?? '',
      }));
  });

  duplicateRows = computed(() =>
    this.duplicateGroups().reduce((total, group) => total + group.rows.length, 0),
  );

  setSelection(selections: Record<string, string[]>): void {
    const [column] = selections['search-column'] ?? [];
    this.searchColumn.set((column ?? 'concept') as SearchColumn);

    const [term] = selections['search-text'] ?? [];
    this.searchText.set(term ?? '');

    const [from, to] = selections['date'] ?? [];
    this.dateRange.set({ from: from ?? '', to: to ?? '' });

    if ((term ?? '') === '') {
      this.tablePager()?.clearSelection();
    }
  }

  setSort(event: { key: string; direction: 'asc' | 'desc' }): void {
    this.sortKey.set(event.key);
    this.sortDirection.set(event.direction);
  }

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
      .subscribe(() => this.tablePager()?.clearSelection());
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
        this.tablePager()?.clearSelection();
      });
  }

  columns = computed<TableColumn[]>(() => {
    return [
      { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
      { key: 'group', label: 'Grupo', class: 'whitespace-nowrap text-text-muted' },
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
    ];
  });

  private compare(a: Transaction, b: Transaction, key: string): number {
    const left = this.sortValue(a, key);
    const right = this.sortValue(b, key);

    if (typeof left === 'number' && typeof right === 'number') {
      return left - right;
    }

    return String(left).localeCompare(String(right), 'es', { numeric: true });
  }

  private sortValue(transaction: Transaction, key: string): string | number {
    switch (key) {
      case 'date':
        return dateTime(transaction.date);
      case 'category':
        return CATEGORY_LABELS.get(transaction.category) ?? transaction.category;
      case 'type':
        return TYPE_LABELS.get(transaction.type) ?? transaction.type;
      case 'debit':
        return transaction.debit;
      case 'credit':
        return transaction.credit;
      case 'balance':
        return transaction.balance;
      default:
        return String(transaction[key as keyof Transaction] ?? '');
    }
  }

  private searchValue(transaction: Transaction, column: SearchColumn): string {
    const value = String(transaction[column] ?? '').toLowerCase();

    if (column === 'category') {
      return `${CATEGORY_LABELS.get(transaction.category) ?? ''} ${value}`;
    }

    if (column === 'type') {
      return `${TYPE_LABELS.get(transaction.type) ?? ''} ${value}`;
    }

    return value;
  }
}
