import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { CreditCardService } from '../../services/credit-card.service';
import { TableColumn } from '../../../../core/components/table/table.component';
import { RecordsTable } from '../../../../shared/components/records-table/records-table.component';
import { ModalService } from '../../../../core/services/modal.service';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { dateInput, dateTime } from '../../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';
import { CreditCard } from '../../interfaces/credit-card.interface';
import { CreditCardFormData } from '../../interfaces/credit-card-form-data.interface';
import { CreditCardForm } from '../credit-card-form/credit-card-form.component';
import { CreditCardBatchEdit } from '../batch-edit/batch-edit.component';

const TYPE_LABELS = new Map(TYPE_OPTIONS.map((option) => [option.id, option.label]));

@Component({
  selector: 'app-credit-card',
  imports: [RecordsTable],
  templateUrl: './credit-card.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreditCards {
  private readonly creditCardService = inject(CreditCardService);
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = viewChild(RecordsTable);

  creditCards = this.creditCardService.creditCards;
  rows = computed(() =>
    this.creditCards().map((creditCard) => ({
      ...creditCard,
      categoryName: this.categories.name(creditCard.category),
    })),
  );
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

  searchValue = (row: Record<string, any>, column: string): string => {
    const value = String(row[column] ?? '');

    if (column === 'category') {
      return `${row['categoryName'] ?? ''} ${value}`;
    }

    if (column === 'type') {
      return `${TYPE_LABELS.get(row['type']) ?? ''} ${value}`;
    }

    return value;
  };

  sortValue = (row: Record<string, any>, key: string): string | number => {
    switch (key) {
      case 'date':
        return dateTime(row['date']);
      case 'categoryName':
        return row['categoryName'] ?? '';
      case 'type':
        return TYPE_LABELS.get(row['type']) ?? '';
      default:
        return typeof row[key] === 'number' ? row[key] : String(row[key] ?? '');
    }
  };

  openEdit({ ids }: { ids: string[] }): void {
    const [id] = ids;
    const creditCard =
      ids.length === 1 ? this.creditCards().find((item) => item.id === id) : undefined;

    const modalId = creditCard
      ? this.modal.open({
          title: 'Editar consumo',
          type: 'info',
          buttons: { okButton: true, closeButton: true },
          component: CreditCardForm,
          data: this.formData(creditCard),
        })
      : this.modal.open({
          title: 'Editar consumos',
          subtitle: `${ids.length} consumos seleccionados`,
          type: 'info',
          buttons: { okButton: true, closeButton: true },
          component: CreditCardBatchEdit,
          data: { ids },
        });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.records()?.clearSelection());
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
        this.records()?.clearSelection();
      });
  }

  private formData(creditCard: CreditCard): CreditCardFormData & { id: string } {
    return {
      id: creditCard.id,
      date: dateInput(creditCard.date),
      cardNumber: creditCard.cardNumber,
      authorizationNumber: creditCard.authorizationNumber,
      description: creditCard.description,
      originalAmount: String(creditCard.originalAmount),
      amountUyu: String(creditCard.amountUyu),
      amountUsd: String(creditCard.amountUsd),
      category: creditCard.category,
      type: creditCard.type,
    };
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
  ]);
}
