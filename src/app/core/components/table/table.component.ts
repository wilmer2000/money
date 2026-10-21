import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

export type CellFormat = 'text' | 'date' | 'currency';

export interface TableColumn {
  key: string;
  label: string;
  format?: CellFormat;
  align?: 'left' | 'right';
  class?: string;
  positiveClass?: string;
}

interface CellView {
  column: TableColumn;
  class: string;
  text: string;
  amount: number | null;
  date: Date | null;
}

interface HeaderView {
  column: TableColumn;
  class: string;
}

@Component({
  selector: 'app-table',
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
      <table class="min-w-full w-full divide-y divide-gray-200 text-left text-sm">
        <thead class="bg-gray-100 text-gray-700 uppercase tracking-wider">
          <tr>
            @for (header of headers(); track header.column.key) {
              <th [class]="header.class">{{ header.column.label }}</th>
            }
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-200 bg-white text-gray-600">
          @for (row of view(); track $index) {
            <tr class="hover:bg-gray-50 transition">
              @for (cell of row; track cell.column.key) {
                <td [class]="cell.class">
                  @if (cell.amount !== null) {
                    {{ cell.amount | currency }}
                  } @else if (cell.date !== null) {
                    {{ cell.date | date: 'dd/MM/yyyy' }}
                  } @else {
                    {{ cell.text }}
                  }
                </td>
              }
            </tr>
          } @empty {
            <tr>
              <td [attr.colspan]="columns().length" class="px-6 py-4 text-center text-gray-400">
                Sin datos
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: ``,
})
export class Table {
  columns = input.required<TableColumn[]>();
  rows = input<readonly unknown[]>([]);

  protected readonly headers = computed<HeaderView[]>(() =>
    this.columns().map((column) => ({ column, class: this.headClass(column) })),
  );

  protected readonly view = computed<CellView[][]>(() => {
    const columns = this.columns();

    return this.rows().map((row) => columns.map((column) => this.cell(row, column)));
  });

  private headClass(column: TableColumn): string {
    return `px-6 py-3 font-medium ${column.align === 'right' ? 'text-right' : 'text-left'}`;
  }

  private cell(row: unknown, column: TableColumn): CellView {
    const value = (row as Record<string, unknown>)[column.key];
    const empty = value === null || value === undefined || value === '';
    const positive = !empty && Number(value) > 0;
    const tone = column.positiveClass && positive ? column.positiveClass : '';
    const align = column.align === 'right' ? 'text-right' : 'text-left';
    const amount = column.format === 'currency' && Number.isFinite(Number(value)) ? Number(value) : null;
    const date = column.format === 'date' && !empty ? this.parseDate(value) : null;

    return {
      column,
      class: `px-6 py-4 ${align} ${column.class ?? ''} ${tone}`,
      text: empty ? '' : String(value),
      amount: empty ? null : amount,
      date,
    };
  }

  private parseDate(value: unknown): Date | null {
    const date = value instanceof Date ? value : new Date(String(value));

    return Number.isNaN(date.getTime()) ? null : date;
  }
}
