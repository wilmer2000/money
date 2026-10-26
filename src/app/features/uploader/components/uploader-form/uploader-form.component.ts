import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TransactionsService } from '../../../transactions/services/transactions.service';

@Component({
  selector: 'app-uploader-form',
  imports: [],
  template: `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <label class="btn btn-primary cursor-pointer">
        <span>Subir CSV</span>
        <input type="file" (change)="uploadFile($event)" accept=".csv" class="hidden" />
      </label>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploaderForm {
  private readonly transactionsService = inject(TransactionsService);

  uploadFile(event: any): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    input.value = '';

    this.transactionsService.upload(file).subscribe();
  }
}
