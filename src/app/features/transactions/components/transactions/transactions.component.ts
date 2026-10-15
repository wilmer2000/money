import { Component, computed, inject } from '@angular/core';
import { Transaction } from '../../interfaces/transaction.interface';
import { TransactionsService } from '../../services/transactions.service';
import { TransactionsUploaderComponent } from '../transactions-uploader/transactions-uploader.component';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-transactions',
  imports: [CurrencyPipe, TransactionsUploaderComponent],
  template: `
    <div class="flex flex-col gap-4 p-6 bg-white rounded-2xl shadow-2xl">
      <app-transactions-uploader />
      <div class="overflow-x-auto border border-gray-200 rounded-lg">
        <table class="min-w-full divide-y divide-gray-200 text-left text-sm">
          <thead class="bg-gray-100 text-gray-700 uppercase tracking-wider">
            <tr>
              <th class="px-6 py-3 font-medium">Fecha</th>
              <th class="px-6 py-3 font-medium">Referencia</th>
              <th class="px-6 py-3 font-medium">Concepto</th>
              <th class="px-6 py-3 font-medium text-right">Debito</th>
              <th class="px-6 py-3 font-medium text-right">Crédito</th>
              <th class="px-6 py-3 font-medium text-right">Saldos</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 bg-white text-gray-600">
            @for (t of transactions(); track t.id) {
              <tr class="hover:bg-gray-50 transition">
                <td class="px-6 py-4 whitespace-nowrap">{{ t.date }}</td>
                <td class="px-6 py-4">{{ t.reference }}</td>
                <td class="px-6 py-4">{{ t.concept }}</td>
                <td class="px-6 py-4 whitespace-nowrap text-right text-red-600 font-medium">
                  {{ t.debit | currency }}
                </td>
                <td
                  class="px-6 py-4 whitespace-nowrap text-right text-gray-400 font-medium"
                  [class.text-green-600]="t.credit > 0"
                >
                  {{ t.credit | currency }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right font-semibold text-gray-600">
                  {{ t.balance | currency }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: ``,
})
export class Transactions {
  private readonly transactionsService = inject(TransactionsService);

  transactions = computed<Transaction[]>(() => this.transactionsService.transactions());
}
