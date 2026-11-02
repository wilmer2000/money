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
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = viewChild(RecordsTable);

  creditCards = this.creditCardService.creditCards;
  filtersConfig = FILTER_CONFIG;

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

  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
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
}
