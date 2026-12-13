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
import { Payment } from '../../../payments/interfaces/payment.interface';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { Filters } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { ModalService } from '../../../../core/services/modal.service';
import { PAYMENT_FILTERS } from '../../filters/payments.filter';
import { PaymentBatchEdit } from '../../../payments/components/batch-edit/batch-edit.component';
import { paymentDuplicateKey } from '../../../payments/utils/duplicates.util';
import { Toggle } from '../../../../core/components/form/toggle/toggle.component';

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
  imports: [Filters, TablePager, FormsModule, Toggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentsWizard {
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly table = viewChild(TablePager);

  rows = input<Payment[]>([]);
  duplicateIds = input<ReadonlySet<unknown>>(new Set<unknown>());
  reviewedIds = input<ReadonlySet<string>>(new Set<string>());
  showDuplicates = input(true);
  duplicateKeys = computed(
    () =>
      new Set(
        this.rows()
          .filter((row) => this.duplicateIds().has(row.id))
          .map(paymentDuplicateKey),
      ),
  );
  changed = output<Payment[]>();
  toggleReviewed = output<string>();
  searchColumn = signal<SearchColumn>('concept');
  searchText = signal('');
  statusFilter = signal('all');
  categoryFilter = signal('all');
  duplicatesOnly = signal(false);
  dateRange = signal({ from: '', to: '' });
  filters = PAYMENT_FILTERS();
  visibleFilters = computed(() =>
    this.filters().filter((filter) => this.showDuplicates() || filter.id !== 'duplicates'),
  );
  sortKey = signal('date');
  sortDirection = signal<'asc' | 'desc'>('desc');
  filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const status = this.statusFilter();
    const category = this.categoryFilter();
    const duplicatesOnly = this.duplicatesOnly();
    const key = this.sortKey();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const { from, to } = this.dateRange();
    const rows = this.rows()
      .filter((payment) => {
        const day = dateOnly(payment.date);
        const matchesStatus =
          status === 'all' || String(payment.status) === (status === 'none' ? '' : status);
        const matchesCategory =
          category === 'all' ||
          (category === 'none' ? !payment.category : payment.category === category);

        return (
          matchesStatus &&
          matchesCategory &&
          (!duplicatesOnly || this.duplicateKeys().has(paymentDuplicateKey(payment))) &&
          (from === '' || day >= from) &&
          (to === '' || day <= to)
        );
      })
      .sort((a, b) => direction * this.compare(a, b, key));

    return term === ''
      ? rows
      : rows.filter((payment) => this.searchValue(payment, column).includes(term));
  });

  displayRows = computed(() => {
    const rows = this.filtered();
    const keys = this.duplicateKeys();
    const groups = new Map<string, Payment[]>();

    for (const row of rows) {
      const key = paymentDuplicateKey(row);

      if (keys.has(key)) {
        groups.set(key, [...(groups.get(key) ?? []), row]);
      }
    }

    const shown = new Set<string>();
    const ordered: Payment[] = [];

    for (const row of rows) {
      const key = paymentDuplicateKey(row);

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

    return ordered;
  });

  // Duplicates stay right below their original, so both are easy to compare.
  highlightRows = computed(
    () =>
      new Set(
        this.rows()
          .filter((row) => this.duplicateKeys().has(paymentDuplicateKey(row)))
          .map((row) => row.id),
      ),
  );

  openEdit({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: ids.length === 1 ? 'Editar pago' : 'Editar pagos',
      subtitle: ids.length === 1 ? undefined : `${ids.length} pagos seleccionados`,
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: PaymentBatchEdit,
      data: {
        ids,
        apply: (targetIds: string[], patch: Partial<Payment>) => this.patch(targetIds, patch),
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
      title: 'Quitar pagos',
      subtitle: `${ids.length} pagos no se guardarán.`,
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

  private patch(ids: string[], patch: Partial<Payment>): void {
    this.changed.emit(
      this.rows().map((row) => (ids.includes(row.id) ? { ...row, ...patch } : row)),
    );
  }

  setSelection(selections: Record<string, string[]>): void {
    const [column] = selections['search-column'] ?? [];
    this.searchColumn.set((column ?? 'concept') as SearchColumn);

    const [term] = selections['search-text'] ?? [];
    this.searchText.set(term ?? '');

    const [status] = selections['status'] ?? [];
    this.statusFilter.set(status ?? 'all');

    const [category] = selections['category'] ?? ['all'];
    this.categoryFilter.set(category ?? 'all');

    this.duplicatesOnly.set(selections['duplicates']?.[0] === 'true');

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
    ...(this.showDuplicates()
      ? [{ key: 'reviewed', label: 'Revisada', class: 'text-center' }]
      : []),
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
