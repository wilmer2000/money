import { inject, Injectable } from '@angular/core';
import { SqlService } from '../../../core/services/sql.service';

export type GroupBy = 'month' | 'year';
export type AmountField = 'debit' | 'credit';

export interface ReportTotals {
  period: string;
  amount: number;
}

@Injectable({
  providedIn: 'root',
})
export class GeneralReportRepository {
  private readonly sqlite = inject(SqlService);

  totals(groupBy: GroupBy, field: AmountField): ReportTotals[] {
    const format = groupBy === 'month' ? '%Y-%m' : '%Y';

    const now = new Date();
    let start = now;
    let where = '';
    let params: number[] = [];

    if (groupBy === 'month') {
      start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      where = 'WHERE CAST(date AS INTEGER) >= ? AND CAST(date AS INTEGER) < ?';
      params = [start.getTime(), end.getTime()];
    }

    const rows = this.sqlite.query<ReportTotals>(
      `SELECT strftime('${format}', CAST(date AS INTEGER) / 1000, 'unixepoch', 'localtime') AS period,
              SUM(debit) AS debit,
              SUM(credit) AS credit
       FROM transactions
              ${where}
       GROUP BY period
       ORDER BY period;`,
      params,
    );
    
    const periods: string[] = [];
    if (groupBy === 'month') {
      for (let d = start; d <= now; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
        periods.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    } else if (rows.length) {
      const years = rows.map((r) => Number(r.period));
      for (let y = Math.min(...years); y <= Math.max(Math.max(...years), now.getFullYear()); y++) {
        periods.push(String(y));
      }
    } else {
      return rows;
    }

    const found = Object.fromEntries(rows.map((r) => [r.period, r.amount]));
    return periods.map((period) => ({ period, amount: found[period] ?? 0 }));
  }
}
