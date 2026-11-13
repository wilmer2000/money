import { inject, Injectable, signal } from '@angular/core';
import { ChartData } from '../../../core/components/chart/chart-data.interface';
import { TransactionsService } from '../../transactions/services/transactions.service';

@Injectable({
  providedIn: 'root',
})
export class GeneralReportService {
  private readonly transactionService = inject(TransactionsService);

  private _chartData = signal<ChartData[]>([]);

  chartData = this._chartData.asReadonly();

  getData(selection: Record<string, string[]>): void {
    this._chartData.set(this.transactionService.getGraph(selection));
  }
}
