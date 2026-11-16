import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { Filters } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { Transaction } from '../../../transactions/interfaces/transaction.interface';
import { SearchColumn } from '../../../transactions/types/search-column.type';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';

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
  selector: 'app-transactions-wizard',
  templateUrl: './transactions-wizard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Filters, TablePager],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionsWizard {
  private readonly categories = inject(CategoriesService);

  rows = input<Transaction[]>([]);
  highlightRows = input<ReadonlySet<unknown> | null>(null);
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
    const rows = this.rows()
      .filter((transaction) => {
        const day = dateOnly(transaction.date);

        return (from === '' || day >= from) && (to === '' || day <= to);
      })
      .sort((a, b) => direction * this.compare(a, b, key));

    return term === ''
      ? rows
      : rows.filter((transaction) => this.searchValue(transaction, column).includes(term));
  });

  displayRows = computed(() =>
    this.filtered().map((transaction) => ({
      ...transaction,
      categoryName: this.categories.name(transaction.category),
    })),
  );

  setSelection(selections: Record<string, string[]>): void {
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
