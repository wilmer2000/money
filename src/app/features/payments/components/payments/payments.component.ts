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
import { ModalService } from '../../../../core/services/modal.service';
import { TableColumn } from '../../../../core/components/table/table.component';
import type { Filter } from '../../../../core/components/filters/filters.component';
import { RecordsTable } from '../../../../shared/components/records-table/records-table.component';
import { dateInput, dateTime } from '../../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../../shared/constants/type.constants';
import { TypeLabelPipe } from '../../../../shared/pipes/type-label.pipe';
import { CategoriesService } from '../../../categories/services/categories.service';
import { UNCATEGORIZED_ID } from '../../../categories/interfaces/category.interface';
import { PaymentForm } from '../payment-form/payment-form.component';
import { PaymentBatchEdit } from '../batch-edit/batch-edit.component';
import { PaymentFormData } from '../../interfaces/payment-form-data.interface';
import { Payment } from '../../interfaces/payment.interface';
import { PaymentService } from '../../services/payments.service';

@Component({
  selector: 'app-payments',
  imports: [RecordsTable],
  templateUrl: './payments.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Payments {
  private readonly paymentService = inject(PaymentService);
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly records = viewChild(RecordsTable);

  payments = this.paymentService.payments;
  rows = computed(() =>
    this.payments().map((payment) => ({
      ...payment,
      categoryName: this.categories.name(payment.category),
    })),
  );
  filters = computed<Filter[]>(() => [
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
        { id: 'transactionType', label: 'Tipo transacción' },
        { id: 'origin', label: 'Origen' },
        { id: 'destination', label: 'Destino' },
        { id: 'status', label: 'Estado' },
      ],
      type: 'search-selection',
    },
    { id: 'search-text', options: [], type: 'search' },
  ]);
  columns = computed<TableColumn[]>(() => [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'transactionType', label: 'Tipo transacción' },
    { key: 'referenceNumber', label: 'Referencia' },
    { key: 'concept', label: 'Concepto' },
    { key: 'categoryName', label: 'Categoría', class: 'text-center' },
    { key: 'type', label: 'Tipo', class: 'text-center', pipe: new TypeLabelPipe() },
    { key: 'origin', label: 'Origen' },
    { key: 'destination', label: 'Destino' },
    { key: 'status', label: 'Estado', class: 'text-center' },
    {
      key: 'amount',
      label: 'Importe',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right font-medium',
    },
  ]);

  searchValue = (payment: Record<string, any>, column: string): string => {
    return String(payment[column] ?? '');
  };

  sortValue = (payment: Record<string, any>, key: string): string | number => {
    switch (key) {
      case 'date':
        return dateTime(payment['date']);
      default:
        return String(payment[key] ?? '');
    }
  };

  openEdit({ ids }: { ids: string[] }): void {
    const [id] = ids;
    const payment = ids.length === 1 ? this.payments().find((item) => item.id === id) : undefined;

    const modalId = payment
      ? this.modal.open({
          title: 'Editar pago',
          type: 'info',
          buttons: { okButton: true, closeButton: true },
          component: PaymentForm,
          data: this.formData(payment),
        })
      : this.modal.open({
          title: 'Editar pagos',
          subtitle: `${ids.length} pagos seleccionados`,
          type: 'info',
          buttons: { okButton: true, closeButton: true },
          component: PaymentBatchEdit,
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
        this.records()?.clearSelection();
      });
  }

  private formData(payment: Payment): PaymentFormData & { id: string } {
    return {
      id: payment.id,
      date: dateInput(payment.date),
      transactionType: payment.transactionType,
      referenceNumber: payment.referenceNumber,
      concept: payment.concept,
      category: payment.category || UNCATEGORIZED_ID,
      type: payment.type || (TYPE_OPTIONS[0].id as PaymentFormData['type']),
      origin: payment.origin,
      destination: payment.destination,
      status: payment.status,
      amount: payment.amount,
    };
  }
}
