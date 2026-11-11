import { Injectable } from '@angular/core';
import { RepositoryBase } from '../../../core/repository/repository.base';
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
export class GeneralReportRepository extends RepositoryBase<ReportTotals> {
  protected table = 'transactions';
  protected defaultOrder = 'date DESC';
  protected idColumn = 'id';

  toRow(entity: ReportTotals): Record<string, unknown> {
    return { period: entity.period, amount: entity.amount };
  }

  fromRow(row: Record<string, any>): ReportTotals {
    return { period: row.period as string, amount: Number(row.amount) };
  }

  totals(groupBy: GroupBy, field: AmountField, category = ''): ReportTotals[] {
    const now = new Date();
    let start = now;
    const conditions: string[] = [];
    const params: (string | number)[] = [];
    // Ventana: 12 meses completos (11 hacia atrás + el actual) para 'month'.
    // Para 'year': sin filtro (todo el histórico).
    if (groupBy === 'month') {
      start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      // Fin exclusivo: mañana a medianoche (para incluir todo el día de hoy)
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      // La columna 'date' viene como 'DD/MM/YYYY'. La normalizamos a 'YYYY-MM-DD',
      // que es lexicográficamente ordenable, para poder comparar por rango.
      const dateExpr = `(substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2))`;
      // start/end formateados en el mismo formato YYYY-MM-DD
      const fmt = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      conditions.push(`${dateExpr} >= ? AND ${dateExpr} < ?`);
      params.push(fmt(start), fmt(end));
    }
    if (category) {
      conditions.push('id_category = ?');
      params.push(category);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    // --- 2. Formato de agrupación -------------------------------------------
    // Se pasa como parámetro (?), no interpolado.
    const format = groupBy === 'month' ? '%Y-%m' : '%Y';
    // Expresión normalizada YYYY-MM-DD reutilizable en SELECT y GROUP BY
    const dateIso = `(substr(date, 7, 4) || '-' || substr(date, 4, 2) || '-' || substr(date, 1, 2))`;
    // --- 3. Query -----------------------------------------------------------
    // SUM(field) se elige dinámicamente; field está restringido por tipo
    // ('debit' | 'credit'), por lo que es seguro interpolarlo.
    const rows = this.sqlite.query<{ period: string; amount: number }>(
      `SELECT strftime(?, ${dateIso}) AS period,
            SUM(${field}) AS amount
     FROM transactions
            ${where}
     GROUP BY period
     ORDER BY period;`,
      [format, ...params],
    );
    // --- 4. Lista completa de períodos (para rellenar huecos con 0) --------
    const periods: string[] = [];
    if (groupBy === 'month') {
      for (let d = start; d <= now; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
        periods.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
    } else if (rows.length) {
      const years = rows.map((r) => Number(r.period));
      const maxYear = Math.max(Math.max(...years), now.getFullYear());
      for (let y = Math.min(...years); y <= maxYear; y++) {
        periods.push(String(y));
      }
    } else {
      // Sin datos y groupBy === 'year' → nada que mostrar
      return rows;
    }
    // --- 5. Merge con ceros -------------------------------------------------
    const found = Object.fromEntries(rows.map((r) => [r.period, r.amount]));
    return periods.map((period) => ({ period, amount: found[period] ?? 0 }));
  }
}
