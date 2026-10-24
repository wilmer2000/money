import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ModalService } from '../../../../core/services/modal.service';
import { TransactionsService } from '../../services/transactions.service';
import { UploadDuplicates } from '../upload-duplicates/upload-duplicates.component';

@Component({
  selector: 'app-transactions-uploader',
  imports: [],
  template: `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <h1 class="text-xl font-semibold text-text-primary">Transacciones</h1>
      <label class="btn btn-primary cursor-pointer">
        <span>Subir CSV</span>
        <input type="file" (change)="uploadFile($event)" accept=".csv" class="hidden" />
      </label>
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
export class TransactionsUploaderComponent {
  private readonly transactionsService = inject(TransactionsService);
  private readonly modal = inject(ModalService);

  uploadFile(event: any): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    input.value = '';

    this.transactionsService.upload(file).subscribe(({ saved, duplicates }) => {
      if (duplicates.length === 0) {
        return;
      }

      this.modal.open({
        title: 'Duplicados omitidos',
        subtitle: `${saved} transacciones importadas y ${duplicates.length} omitidas por coincidir con la base de datos o con el propio CSV.`,
        type: 'warning',
        buttons: { okButton: false, closeButton: true },
        component: UploadDuplicates,
        data: { duplicates },
      });
    });
  }
}
