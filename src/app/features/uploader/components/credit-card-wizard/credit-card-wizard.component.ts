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
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { CreditCard } from '../../../credit-card/interfaces/credit-card.interface';
import { creditCardDuplicateKey } from '../../../credit-card/utils/credit-card-duplicates.util';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { ModalService } from '../../../../core/services/modal.service';
import { Filters } from '../../../../core/components/filters/filters.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { Container } from '../../../../shared/components/container/container.component';

type SearchColumn = 'cardNumber' | 'authorizationNumber' | 'description';

const FILTER_CONFIG: Filter[] = [
  { id: 'date', title: '', options: [], type: 'date-range' },
  {
    id: 'search-column',
    options: [
      { id: 'cardNumber', label: 'Tarjeta' },
      { id: 'authorizationNumber', label: 'Autorización' },
      { id: 'description', label: 'Descripción' },
    ],
    type: 'search-selection',
  },
  { id: 'search-text', options: [], type: 'search' },
];

@Component({
  selector: 'app-credit-card-wizard',
  templateUrl: './credit-card-wizard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Container, Filters, TablePager],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreditCardWizard {
  private readonly creditCardService = inject(CreditCardService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tablePager = viewChild(TablePager);
  private readonly duplicateGroups = this.creditCardService.duplicates;

  creditCards = this.creditCardService.creditCards;
  searchColumn = signal<SearchColumn>('cardNumber');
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
    const rows = this.creditCards()
      .filter((creditCard) => {
        const day = dateOnly(creditCard.date);

        return (from === '' || day >= from) && (to === '' || day <= to);
      })
      .sort((a, b) => direction * this.compare(a, b, key));

    return term === ''
      ? rows
      : rows.filter((creditCard) => this.searchValue(creditCard, column).includes(term));
  });

  rows = computed(() => {
    const groups = new Map(
      this.duplicateGroups().map((group, index) => [
        group.key,
        `${index + 1}/${group.rows.length}`,
      ]),
    );

    return this.filtered()
      .filter((creditCard) => groups.has(creditCardDuplicateKey(creditCard)))
      .map((creditCard) => ({
        ...creditCard,
        group: groups.get(creditCardDuplicateKey(creditCard)) ?? '',
      }));
  });

  duplicateRows = computed(() =>
    this.duplicateGroups().reduce((total, group) => total + group.rows.length, 0),
  );

  setSelection(selections: Record<string, string[]>): void {
    const [column] = selections['search-column'] ?? [];
    this.searchColumn.set((column ?? 'cardNumber') as SearchColumn);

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

  openRemove({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: 'Eliminar consumos',
      subtitle: `${ids.length} consumos se eliminarán de forma permanente.`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.creditCardService.removeSelected(ids);
        this.tablePager()?.clearSelection();
      });
  }

  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'group', label: 'Grupo', class: 'whitespace-nowrap text-text-muted' },
    { key: 'cardNumber', label: 'Tarjeta', class: 'whitespace-nowrap' },
    { key: 'authorizationNumber', label: 'Autorización' },
    { key: 'description', label: 'Descripción' },
    {
      key: 'originalAmount',
      label: 'Importe original',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right font-medium',
    },
    {
      key: 'amountUyu',
      label: 'Pesos',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-red-600 font-medium',
    },
    {
      key: 'amountUsd',
      label: 'Dólares',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-text-muted font-medium',
    },
  ]);

  private compare(a: CreditCard, b: CreditCard, key: string): number {
    const left = this.sortValue(a, key);
    const right = this.sortValue(b, key);

    if (typeof left === 'number' && typeof right === 'number') {
      return left - right;
    }

    return String(left).localeCompare(String(right), 'es', { numeric: true });
  }

  private sortValue(creditCard: CreditCard, key: string): string | number {
    switch (key) {
      case 'date':
        return dateTime(creditCard.date);
      case 'originalAmount':
        return creditCard.originalAmount;
      case 'amountUyu':
        return creditCard.amountUyu;
      case 'amountUsd':
        return creditCard.amountUsd;
      default:
        return String(creditCard[key as keyof CreditCard] ?? '');
    }
  }

  private searchValue(creditCard: CreditCard, column: SearchColumn): string {
    return String(creditCard[column] ?? '').toLowerCase();
  }
}
