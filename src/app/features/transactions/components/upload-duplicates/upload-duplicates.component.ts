import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Table, TableColumn } from '../../../../core/components/table/table.component';
import { CategoryLabelPipe } from '../../../../shared/pipes/category-label.pipe';
import { UploadDuplicatesData } from '../../interfaces/upload-duplicates-data.interface';

@Component({
  selector: 'app-upload-duplicates',
  imports: [Table],
  template: ` <app-table [columns]="columns" [rows]="rows()" /> `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploadDuplicates {
  data = input<UploadDuplicatesData>({ duplicates: [] });

  readonly columns: TableColumn[] = [
    { key: 'date', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'reference', label: 'Referencia' },
    { key: 'concept', label: 'Concepto' },
    { key: 'category', label: 'Categoría', pipe: new CategoryLabelPipe() },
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
      class: 'whitespace-nowrap text-right text-text-muted font-medium',
    },
    {
      key: 'balance',
      label: 'Saldos',
      format: 'currency',
      headClass: 'text-right',
      class: 'whitespace-nowrap text-right text-gray-600 font-semibold',
    },
    { key: 'origin', label: 'Origen', class: 'whitespace-nowrap' },
  ];

  rows = computed(() =>
    this.data().duplicates.map(({ transaction, origin }) => ({
      ...transaction,
      origin: origin === 'database' ? 'Base de datos' : 'CSV',
    })),
  );
}
