import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TransactionsService } from '../../services/transactions.service';

@Component({
  selector: 'app-transactions-uploader',
  imports: [],
  template: `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <h1 class="text-xl font-semibold text-gray-800">Transactions</h1>
      <label
        class="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md shadow transition"
      >
        <span>Upload CSV</span>
        <input type="file" (change)="uploadFile($event)" accept=".csv" class="hidden" />
      </label>
    </div>
  `,
  styles: `:host { display: block; width: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionsUploaderComponent {
  private readonly transactionsService = inject(TransactionsService);

  uploadFile(event: any): void {
    const file: File = event.target?.files[0];
    if (!file) {
      return;
    }

    this.transactionsService.upload(file).subscribe();
  }
}
