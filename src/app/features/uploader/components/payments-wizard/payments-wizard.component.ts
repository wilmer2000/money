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
import { PaymentService } from '../../../payments/services/payments.service';
import { Payment } from '../../../payments/interfaces/payment.interface';
import { paymentDuplicateKey } from '../../../payments/utils/duplicates.util';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { ModalService } from '../../../../core/services/modal.service';
import { Filters } from '../../../../core/components/filters/filters.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { Container } from '../../../../shared/components/container/container.component';

type SearchColumn =
  'concept' | 'referenceNumber' | 'transactionType' | 'origin' | 'destination' | 'status';

const FILTER_CONFIG: Filter[] = [
  {
    id: 'status',
    title: 'Estado',
    options: [
      { id: 'all', label: 'Todos' },
      { id: 'none', label: 'Vacío' },
      { id: 'procesado', label: 'Procesado' },
      { id: 'error', label: 'Error' },
    ],
    type: 'single',
  },
  { id: 'date', title: '', options: [], type: 'date-range' },
  {
    id: 'search-column',
    options: [
      { id: 'concept', label: 'Concepto' },
      { id: 'referenceNumber', label: 'Referencia' },
      { id: 'transactionType', label: 'Tipo' },
      { id: 'origin', label: 'Origen' },
      { id: 'destination', label: 'Destino' },
      { id: 'status', label: 'Estado' },
    ],
    type: 'search-selection',
  },
  { id: 'search-text', options: [], type: 'search' },
];

@Component({
  selector: 'app-payments-wizard',
  templateUrl: './payments-wizard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Container, Filters, TablePager],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsWizard {
  private readonly paymentService = inject(PaymentService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tablePager = viewChild(TablePager);
  private readonly duplicateGroups = this.paymentService.duplicates;

  payments = this.paymentService.payments;
  searchColumn = signal<SearchColumn>('concept');
  searchText = signal('');
  statusFilter = signal('all');
  dateRange = signal({ from: '', to: '' });
  filtersConfig = signal<Filter[]>(FILTER_CONFIG);
  sortKey = signal('date');
  sortDirection = signal<'asc' | 'desc'>('desc');
  filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const status = this.statusFilter();
    const key = this.sortKey();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const { from, to } = this.dateRange();
    const rows = this.payments()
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
      .filter((payment) => groups.has(paymentDuplicateKey(payment)))
      .map((payment) => ({
        ...payment,
        group: groups.get(paymentDuplicateKey(payment)) ?? '',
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

    const [status] = selections['status'] ?? [];
    this.statusFilter.set(status ?? 'all');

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

  openRemove({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: 'Eliminar pagos',
      subtitle: `${ids.length} pagos se eliminarán de forma permanente.`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.paymentService.removeSelected(ids);
        this.tablePager()?.clearSelection();
      });
  }

  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'group', label: 'Grupo', class: 'whitespace-nowrap text-text-muted' },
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
