import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TransactionsUploaderComponent } from '../transactions-uploader/transactions-uploader.component';
import { TransactionsService } from '../../services/transactions.service';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { ModalService } from '../../../../core/services/modal.service';
import { BatchEdit } from '../batch-edit/batch-edit.component';
import { dateTime } from '../../../../core/utils/date.util';
import { Transaction } from '../../interfaces/transaction.interface';
import { CATEGORY_OPTIONS } from '../../../../shared/constants/category.constants';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';

type SearchColumn = 'reference' | 'concept' | 'description' | 'category' | 'type';

const CATEGORY_LABELS = new Map(CATEGORY_OPTIONS.map((option) => [option.id, option.label]));
const TYPE_LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

@Component({
  selector: 'app-transactions',
  imports: [TransactionsUploaderComponent, TablePager],
  template: `
    <div class="flex flex-col gap-4 p-6 bg-white rounded-2xl shadow-2xl">
      <app-transactions-uploader />
      <div class="flex flex-col sm:flex-row sm:items-center gap-3">
        <label class="flex items-center gap-2 text-sm font-medium text-gray-700">
          Buscar en
          <select
            [value]="searchColumn()"
            (change)="setSearchColumn($event)"
            class="h-10 px-3 rounded-md border border-gray-300 text-sm font-normal text-gray-900 focus:border-blue-500 focus:outline-none"
          >
            @for (column of searchColumns; track column.key) {
              <option [value]="column.key">{{ column.label }}</option>
            }
          </select>
        </label>
        <input
          type="search"
          [value]="searchText()"
          (input)="setSearchText($event)"
          placeholder="Texto a buscar..."
          class="h-10 px-3 rounded-md border border-gray-300 text-sm font-normal text-gray-900 focus:border-blue-500 focus:outline-none sm:flex-1"
        />
        <p class="text-sm text-gray-500 whitespace-nowrap">
          {{ filtered().length }} de {{ transactions().length }} coincidencias
        </p>
      </div>
      <app-table-pager
        [columns]="columns"
        [rows]="filtered()"
        [size]="10"
        [selectable]="true"
        rowKey="id"
        (editFields)="openEdit($event)"
      >
        <button
          type="button"
          class="h-9 px-4 rounded-md border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition whitespace-nowrap"
          (click)="toggleDateOrder()"
        >
          Fecha {{ dateOrder() === 'desc' ? '↓' : '↑' }}
        </button>
      </app-table-pager>
    </div>
  `,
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

  transactions = this.transactionsService.transactions;

  readonly searchColumns: { key: SearchColumn; label: string }[] = [
    { key: 'reference', label: 'Referencia' },
    { key: 'concept', label: 'Concepto' },
    { key: 'description', label: 'Descripción' },
    { key: 'category', label: 'Categoría' },
    { key: 'type', label: 'Tipo' },
  ];
  readonly searchColumn = signal<SearchColumn>('concept');
  readonly searchText = signal('');
  readonly dateOrder = signal<'desc' | 'asc'>('desc');

  readonly filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const order = this.dateOrder() === 'asc' ? 1 : -1;
    const rows = [...this.transactions()].sort(
      (a, b) => order * (dateTime(a.date) - dateTime(b.date)),
    );

    return term === ''
      ? rows
      : rows.filter((transaction) => this.searchValue(transaction, column).includes(term));
  });

  toggleDateOrder(): void {
    this.dateOrder.update((order) => (order === 'desc' ? 'asc' : 'desc'));
  }

  setSearchColumn(event: Event): void {
    this.searchColumn.set((event.target as HTMLSelectElement).value as SearchColumn);
  }

  setSearchText(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  openEdit({ ids }: { ids: string[] }): void {
    this.modal.open({
      title: 'Editar transacciones',
      subtitle: `${ids.length} transacciones seleccionadas`,
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: BatchEdit,
      data: { ids },
    });
  }

  readonly columns: TableColumn[] = [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'reference', label: 'Referencia' },
    { key: 'concept', label: 'Concepto' },
    { key: 'category', label: 'Categoría', format: 'category' },
    { key: 'type', label: 'Tipo', format: 'type' },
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
      class: 'whitespace-nowrap text-right text-gray-400 font-medium',
    },
    {
      key: 'balance',
      label: 'Saldos',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-gray-600 font-semibold',
    },
  ];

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
