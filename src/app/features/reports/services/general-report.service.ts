import { inject, Injectable, signal, Signal } from '@angular/core';
import { ChartData } from '../../../core/components/chart/chart-data.interface';
import { AmountField, GroupBy } from '../../../shared/types/common.type';
import { TransactionsService } from '../../transactions/services/transactions.service';

const MONTH = new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric' });
const COLORS: Record<AmountField, string> = {
  debit: 'hsl(10 70% 55%)',
  credit: 'hsl(150 70% 50%)',
};

function labelFor(period: string, groupBy: GroupBy): string {
  if (groupBy === 'year') {
    return period;
  }

  const [year, month] = period.split('-').map(Number);

  return MONTH.format(new Date(year, month - 1, 1));
}

@Injectable({
  providedIn: 'root',
})
export class GeneralReportService {
  private readonly transactionService = inject(TransactionsService);

  private _data = signal<ChartData[]>([]);

  data: Signal<ChartData[]> = this._data.asReadonly();

  getData(groupBy: GroupBy, field: AmountField = 'debit', category = ''): void {
  }
}
