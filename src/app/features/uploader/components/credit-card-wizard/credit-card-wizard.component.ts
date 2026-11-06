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
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';

type SearchColumn = 'cardNumber' | 'authorizationNumber' | 'description' | 'category' | 'type';

const TYPE_LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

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
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tablePager = viewChild(TablePager);
  private readonly duplicateGroups = this.creditCardService.duplicates;

  creditCards = this.creditCardService.creditCards;
  searchColumn = signal<SearchColumn>('cardNumber');
  searchText = signal('');
  typeFilter = signal('all');
  categoryFilter = signal('all');
  dateRange = signal({ from: '', to: '' });
  filtersConfig = computed<Filter[]>(() => [
    {
      id: 'type',
      title: 'Tipos',
      options: [{ id: 'all', label: 'Todas' }, { id: 'none', label: 'Vacío' }, ...TYPE_OPTIONS],
      type: 'single',
    },
    {
      id: 'category',
      title: 'Categoria',
      options: [
        { id: 'all', label: 'Todas' },
        { id: 'none', label: 'Vacío' },
        ...this.categories.options(),
      ],
      type: 'multi',
    },
    { id: 'date', title: '', options: [], type: 'date-range' },
    {
      id: 'search-column',
      options: [
        { id: 'cardNumber', label: 'Tarjeta' },
        { id: 'authorizationNumber', label: 'Autorización' },
        { id: 'description', label: 'Descripción' },
        { id: 'category', label: 'Categoría' },
        { id: 'type', label: 'Tipo' },
      ],
      type: 'search-selection',
    },
    { id: 'search-text', options: [], type: 'search' },
  ]);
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
        const type = this.typeFilter();
        const category = this.categoryFilter();

        return (
          (from === '' || day >= from) &&
          (to === '' || day <= to) &&
          (type === 'all' || String(creditCard.type) === (type === 'none' ? '' : type)) &&
          (category === 'all' ||
            String(creditCard.category) === (category === 'none' ? '' : category))
        );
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
        categoryName: this.categories.name(creditCard.category),
        group: groups.get(creditCardDuplicateKey(creditCard)) ?? '',
      }));
  });

  duplicateRows = computed(() =>
    this.duplicateGroups().reduce((total, group) => total + group.rows.length, 0),
  );

  setSelection(selections: Record<string, string[]>): void {
    const [type] = selections['type'] ?? ['all'];
    this.typeFilter.set(type ?? 'all');

    const [category] = selections['category'] ?? ['all'];
    this.categoryFilter.set(category ?? 'all');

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
    { key: 'categoryName', label: 'Categoría', class: 'text-center' },
    { key: 'type', label: 'Tipo', class: 'text-center', pipe: new TypeLabelPipe() },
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
      case 'categoryName':
        return this.categories.name(creditCard.category);
      case 'type':
        return TYPE_LABELS.get(creditCard.type) ?? creditCard.type;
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
    const value = String(creditCard[column] ?? '').toLowerCase();

    if (column === 'category') {
      return `${this.categories.name(creditCard.category)} ${value}`.toLowerCase();
    }

    if (column === 'type') {
      return `${TYPE_LABELS.get(creditCard.type) ?? ''} ${value}`.toLowerCase();
    }

    return value;
  }
}
