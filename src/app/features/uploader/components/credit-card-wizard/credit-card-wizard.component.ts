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
import { CreditCard } from '../../../credit-card/interfaces/credit-card.interface';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { Filters } from '../../../../core/components/filters/filters.component';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { ModalService } from '../../../../core/services/modal.service';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';
import { CREDIT_CARD_FILTERS } from '../../../credit-card/filters/credit-card.filter';
import { CreditCardBatchEdit } from '../../../credit-card/components/batch-edit/batch-edit.component';
import { creditCardDuplicateKey } from '../../../credit-card/utils/credit-card-duplicates.util';
import { Toggle } from '../../../../core/components/form/toggle/toggle.component';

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
  imports: [Filters, TablePager, FormsModule, Toggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreditCardWizard {
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly table = viewChild(TablePager);

  rows = input<CreditCard[]>([]);
  duplicateIds = input<ReadonlySet<unknown>>(new Set<unknown>());
  reviewedIds = input<ReadonlySet<string>>(new Set<string>());
  showDuplicates = input(true);
  duplicateKeys = computed(
    () =>
      new Set(
        this.rows()
          .filter((row) => this.duplicateIds().has(row.id))
          .map(creditCardDuplicateKey),
      ),
  );
  changed = output<CreditCard[]>();
  toggleReviewed = output<string>();
  searchColumn = signal<SearchColumn>('cardNumber');
  searchText = signal('');
  typeFilter = signal('all');
  categoryFilter = signal('all');
  duplicatesOnly = signal(false);
  dateRange = signal({ from: '', to: '' });
  filters = CREDIT_CARD_FILTERS();
  visibleFilters = computed(() =>
    this.filters().filter((filter) => this.showDuplicates() || filter.id !== 'duplicates'),
  );

  sortKey = signal('date');
  sortDirection = signal<'asc' | 'desc'>('desc');
  filtered = computed(() => {
    const term = this.searchText().trim().toLowerCase();
    const column = this.searchColumn();
    const key = this.sortKey();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const { from, to } = this.dateRange();
    const duplicatesOnly = this.duplicatesOnly();
    const rows = this.rows()
      .filter((creditCard) => {
        const day = dateOnly(creditCard.date);
        const type = this.typeFilter();
        const category = this.categoryFilter();

        return (
          (from === '' || day >= from) &&
          (to === '' || day <= to) &&
          (!duplicatesOnly || this.duplicateKeys().has(creditCardDuplicateKey(creditCard))) &&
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

  displayRows = computed(() => {
    const rows = this.filtered();
    const keys = this.duplicateKeys();
    const groups = new Map<string, CreditCard[]>();

    for (const row of rows) {
      const key = creditCardDuplicateKey(row);

      if (keys.has(key)) {
        groups.set(key, [...(groups.get(key) ?? []), row]);
      }
    }

    const shown = new Set<string>();
    const ordered: CreditCard[] = [];

    for (const row of rows) {
      const key = creditCardDuplicateKey(row);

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

    return ordered.map((creditCard) => ({
      ...creditCard,
      categoryName: this.categories.name(creditCard.category),
    }));
  });

  // Duplicates stay right below their original, so both are easy to compare.
  highlightRows = computed(
    () =>
      new Set(
        this.rows()
          .filter((row) => this.duplicateKeys().has(creditCardDuplicateKey(row)))
          .map((row) => row.id),
      ),
  );

  openEdit({ ids }: { ids: string[] }): void {
    const modalId = this.modal.open({
      title: ids.length === 1 ? 'Editar resumen' : 'Editar resúmenes',
      subtitle: ids.length === 1 ? undefined : `${ids.length} resúmenes seleccionados`,
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: CreditCardBatchEdit,
      data: {
        ids,
        apply: (targetIds: string[], patch: Partial<CreditCard>) => this.patch(targetIds, patch),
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
      title: 'Quitar resúmenes',
      subtitle: `${ids.length} resúmenes no se guardarán.`,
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

  private patch(ids: string[], patch: Partial<CreditCard>): void {
    this.changed.emit(
      this.rows().map((row) => (ids.includes(row.id) ? { ...row, ...patch } : row)),
    );
  }

  setSelection(selections: Record<string, string[]>): void {
    const [type] = selections['type'] ?? ['all'];
    this.typeFilter.set(type ?? 'all');

    const [category] = selections['category'] ?? ['all'];
    this.categoryFilter.set(category ?? 'all');

    this.duplicatesOnly.set(selections['duplicates']?.[0] === 'true');

    const [column] = selections['search-column'] ?? [];
    this.searchColumn.set((column ?? 'cardNumber') as SearchColumn);

    const [term] = selections['search-text'] ?? [];
    this.searchText.set(term ?? '');

    const [from, to] = selections['date'] ?? [];
    this.dateRange.set({ from: from ?? '', to: to ?? '' });
  }

  setSort(event: { key: string; direction: 'asc' | 'desc' }): void {
    this.sortKey.set(event.key);
    this.sortDirection.set(event.direction);
  }

  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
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
    ...(this.showDuplicates()
      ? [{ key: 'reviewed', label: 'Revisada', class: 'text-center' }]
      : []),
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
