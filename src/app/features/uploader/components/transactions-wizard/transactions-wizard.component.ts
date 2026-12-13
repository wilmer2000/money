import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { Filters } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { ModalService } from '../../../../core/services/modal.service';
import { Transaction } from '../../../transactions/interfaces/transaction.interface';
import { SearchColumn } from '../../../transactions/types/search-column.type';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';
import { BatchEdit } from '../../../transactions/components/batch-edit/batch-edit.component';
import { duplicateKey } from '../../../transactions/utils/transaction-duplicates.util';
import { Toggle } from '../../../../core/components/form/toggle/toggle.component';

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
  { id: 'duplicates', title: 'Solo duplicados', options: [], type: 'toggle' },
];

@Component({
  selector: 'app-transactions-wizard',
  templateUrl: './transactions-wizard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Filters, TablePager, FormsModule, Toggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionsWizard {
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly table = viewChild(TablePager);

  rows = input<Transaction[]>([]);
  duplicateIds = input<ReadonlySet<unknown>>(new Set<unknown>());
  reviewedIds = input<ReadonlySet<string>>(new Set<string>());
  showDuplicates = input(true);
  duplicateKeys = computed(
    () =>
      new Set(
        this.rows()
          .filter((row) => this.duplicateIds().has(row.id))
          .map(duplicateKey),
      ),
  );
  changed = output<Transaction[]>();
  toggleReviewed = output<string>();
  searchColumn = signal<SearchColumn>('concept');
  searchText = signal('');
  categoryFilter = signal('all');
  duplicatesOnly = signal(false);
  dateRange = signal({ from: '', to: '' });
  filtersConfig = computed<Filter[]>(() => [
    {
      id: 'category',
      title: 'Categoría',
      options: [
        { id: 'all', label: 'Todas' },
        { id: 'none', label: 'Vacío' },
        ...this.categories.options(),
      ],
      type: 'single',
    },
    ...FILTER_CONFIG.filter((filter) => this.showDuplicates() || filter.id !== 'duplicates'),
  ]);
  sortKey = signal('date');
  sortDirection = signal<'asc' | 'desc'>('desc');
  filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const key = this.sortKey();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const { from, to } = this.dateRange();
    const category = this.categoryFilter();
    const duplicatesOnly = this.duplicatesOnly();
    const rows = this.rows()
      .filter((transaction) => {
        const day = dateOnly(transaction.date);

        return (
          (from === '' || day >= from) &&
          (to === '' || day <= to) &&
          (!duplicatesOnly || this.duplicateKeys().has(duplicateKey(transaction))) &&
          (category === 'all' ||
            String(transaction.category) === (category === 'none' ? '' : category))
        );
      })
      .sort((a, b) => direction * this.compare(a, b, key));

    return term === ''
      ? rows
      : rows.filter((transaction) => this.searchValue(transaction, column).includes(term));
  });

  displayRows = computed(() => {
    const rows = this.filtered();
    const keys = this.duplicateKeys();
    const groups = new Map<string, Transaction[]>();

    for (const row of rows) {
      const key = duplicateKey(row);

      if (keys.has(key)) {
        groups.set(key, [...(groups.get(key) ?? []), row]);
      }
    }

    const shown = new Set<string>();
    const ordered: Transaction[] = [];

    for (const row of rows) {
      const key = duplicateKey(row);

      if (!keys.has(key)) {
        ordered.push(row);
        continue;
      }

      if (shown.has(key)) {
        continue;
      }

      shown.add(key);
      ordered.push(...(groups.get(key) ?? [row]));
    }

    return ordered.map((transaction) => ({
      ...transaction,
      categoryName: this.categories.name(transaction.category),
    }));
  });

  // Duplicates stay right below their original, so both are easy to compare.
  highlightRows = computed(
    () =>
      new Set(
        this.rows()
          .filter((row) => this.duplicateKeys().has(duplicateKey(row)))
          .map((row) => row.id),
      ),
  );

  openEdit({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: ids.length === 1 ? 'Editar transacción' : 'Editar transacciones',
      subtitle: ids.length === 1 ? undefined : `${ids.length} transacciones seleccionadas`,
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: BatchEdit,
      data: {
        ids,
        apply: (targetIds: string[], patch: Partial<Transaction>) => this.patch(targetIds, patch),
      },
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.table()?.clearSelection());
  }

  openRemove({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: 'Quitar transacciones',
      subtitle: `${ids.length} transacciones no se guardarán.`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.changed.emit(this.rows().filter((row) => !ids.includes(row.id)));
        this.table()?.clearSelection();
      });
  }

  private patch(ids: string[], patch: Partial<Transaction>): void {
    this.changed.emit(
      this.rows().map((row) => (ids.includes(row.id) ? { ...row, ...patch } : row)),
    );
  }

  setSelection(selections: Record<string, string[]>): void {
    const [category] = selections['category'] ?? ['all'];
    this.categoryFilter.set(category ?? 'all');

    this.duplicatesOnly.set(selections['duplicates']?.[0] === 'true');

    const [column] = selections['search-column'] ?? [];
    this.searchColumn.set((column ?? 'concept') as SearchColumn);

    const [term] = selections['search-text'] ?? [];
    this.searchText.set(term ?? '');

    const [from, to] = selections['date'] ?? [];
    this.dateRange.set({ from: from ?? '', to: to ?? '' });
  }

  setSort(event: { key: string; direction: 'asc' | 'desc' }): void {
    this.sortKey.set(event.key);
    this.sortDirection.set(event.direction);
  }

  columns = computed<TableColumn[]>(() => {
    return [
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
      ...(this.showDuplicates()
        ? [{ key: 'reviewed', label: 'Revisada', class: 'text-center' }]
        : []),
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
        return this.categories.name(transaction.category);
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
      return `${this.categories.name(transaction.category)} ${value}`;
    }

    if (column === 'type') {
      return `${TYPE_LABELS.get(transaction.type) ?? ''} ${value}`;
    }

    return value;
  }
}
