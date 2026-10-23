import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TransactionsUploaderComponent } from '../transactions-uploader/transactions-uploader.component';
import { TransactionsService } from '../../services/transactions.service';
import { TableColumn } from '../../../../core/components/table/table.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { ModalService } from '../../../../core/services/modal.service';
import { BatchEdit } from '../batch-edit/batch-edit.component';

@Component({
  selector: 'app-transactions',
  imports: [TransactionsUploaderComponent, TablePager],
  template: `
    <div class="flex flex-col gap-4 p-6 bg-white rounded-2xl shadow-2xl">
      <app-transactions-uploader />
      <app-table-pager
        [columns]="columns"
        [rows]="transactions()"
        [size]="10"
        [selectable]="true"
        rowKey="id"
        (editFields)="openEdit($event)"
      />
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
    { key: 'category', label: 'Categoría' },
    { key: 'type', label: 'Tipo' },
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
}
