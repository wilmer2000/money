import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { Payment } from '../../../payments/interfaces/payment.interface';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { Filters } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { PAYMENT_FILTERS } from '../../filters/payments.filter';

type SearchColumn =
  'concept' | 'referenceNumber' | 'transactionType' | 'origin' | 'destination' | 'status';

@Component({
  selector: 'app-payments-wizard',
  templateUrl: './payments-wizard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Filters, TablePager],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsWizard {
  rows = input<Payment[]>([]);
  highlightRows = input<ReadonlySet<unknown> | null>(null);
  searchColumn = signal<SearchColumn>('concept');
  searchText = signal('');
  statusFilter = signal('all');
  dateRange = signal({ from: '', to: '' });
  filters = signal<Filter[]>(PAYMENT_FILTERS());
  sortKey = signal('date');
  sortDirection = signal<'asc' | 'desc'>('desc');
  filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const status = this.statusFilter();
    const key = this.sortKey();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const { from, to } = this.dateRange();
    const rows = this.rows()
      .filter((payment) => {
        const day = dateOnly(payment.date);
        const matchesStatus =
          status === 'all' || String(payment.status) === (status === 'none' ? '' : status);

        return matchesStatus && (from === '' || day >= from) && (to === '' || day <= to);
      })
      .sort((a, b) => direction * this.compare(a, b, key));

    return term === ''
      ? rows
      : rows.filter((payment) => this.searchValue(payment, column).includes(term));
  });

  setSelection(selections: Record<string, string[]>): void {
    const [column] = selections['search-column'] ?? [];
    this.searchColumn.set((column ?? 'concept') as SearchColumn);

    const [term] = selections['search-text'] ?? [];
    this.searchText.set(term ?? '');

    const [status] = selections['status'] ?? [];
    this.statusFilter.set(status ?? 'all');

    const [from, to] = selections['date'] ?? [];
    this.dateRange.set({ from: from ?? '', to: to ?? '' });
  }

  setSort(event: { key: string; direction: 'asc' | 'desc' }): void {
    this.sortKey.set(event.key);
    this.sortDirection.set(event.direction);
  }

  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'transactionType', label: 'Tipo' },
    { key: 'referenceNumber', label: 'Referencia' },
    { key: 'concept', label: 'Concepto' },
    { key: 'origin', label: 'Origen' },
    { key: 'destination', label: 'Destino' },
    { key: 'status', label: 'Estado' },
    {
      key: 'amount',
      label: 'Importe',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right font-medium',
    },
  ]);

  private compare(a: Payment, b: Payment, key: string): number {
    const left = this.sortValue(a, key);
    const right = this.sortValue(b, key);

    if (typeof left === 'number' && typeof right === 'number') {
      return left - right;
    }

    return String(left).localeCompare(String(right), 'es', { numeric: true });
  }

  private sortValue(payment: Payment, key: string): string | number {
    switch (key) {
      case 'date':
        return dateTime(payment.date);
      default:
        return String(payment[key as keyof Payment] ?? '');
    }
  }

  private searchValue(payment: Payment, column: SearchColumn): string {
    return String(payment[column] ?? '').toLowerCase();
  }
}
