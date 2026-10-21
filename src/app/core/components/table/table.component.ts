import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';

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

interface RowView {
  key: unknown;
  selected: boolean;
  cells: CellView[];
}

@Component({
  selector: 'app-table',
  imports: [CurrencyPipe, DatePipe],
  template: `
    <div class="flex flex-col gap-2 w-full">
      <div class="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
        <table class="min-w-full w-full divide-y divide-gray-200 text-left text-sm">
          <thead class="bg-gray-100 text-gray-700 uppercase tracking-wider">
            <tr>
              @if (selectable()) {
                <th class="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    class="cursor-pointer"
                    [checked]="allPageSelected()"
                    [indeterminate]="somePageSelected()"
                    (change)="togglePage($event)"
                  />
                </th>
              }
              @for (header of headers(); track header.column.key) {
                <th [class]="header.class">{{ header.column.label }}</th>
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 bg-white text-gray-600">
            @for (row of view(); track row.key) {
              <tr class="hover:bg-gray-50 transition">
                @if (selectable()) {
                  <td class="w-10 px-4 py-4">
                    <input
                      type="checkbox"
                      class="cursor-pointer"
                      [checked]="row.selected"
                      (change)="toggle(row.key)"
                    />
                  </td>
                }
                @for (cell of row.cells; track cell.column.key) {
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
                <td
                  [attr.colspan]="columns().length + (selectable() ? 1 : 0)"
                  class="px-6 py-4 text-center text-gray-400"
                >
                  Sin datos
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      @if (selectable()) {
        <p class="px-1 text-sm text-gray-500">{{ selectedCount() }} selected</p>
      }
    </div>
  `,
  styles: ``,
})
export class Table {
  columns = input.required<TableColumn[]>();
  rows = input<readonly unknown[]>([]);
  selectable = input(false);
  rowKey = input('');

  selectionChange = output<unknown[]>();

  protected readonly selected = signal<ReadonlySet<unknown>>(new Set());

  // View models are derived once per input change, so the template only reads
  // signals and never calls formatting helpers.
  protected readonly headers = computed<HeaderView[]>(() =>
    this.columns().map((column) => ({ column, class: this.headClass(column) })),
  );

  protected readonly view = computed<RowView[]>(() => {
    const columns = this.columns();
    const selected = this.selected();

    return this.rows().map((row) => {
      const key = this.keyOf(row);

      return {
        key,
        selected: selected.has(key),
        cells: columns.map((column) => this.cell(row, column)),
      };
    });
  });

  protected readonly selectedCount = computed(() => this.selected().size);

  protected readonly allPageSelected = computed(
    () => this.view().length > 0 && this.view().every((row) => this.selected().has(row.key)),
  );

  protected readonly somePageSelected = computed(
    () => !this.allPageSelected() && this.view().some((row) => this.selected().has(row.key)),
  );

  protected toggle(key: unknown): void {
    this.selected.update((current) => {
      const next = new Set(current);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
    this.emitSelection();
  }

  protected togglePage(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    this.selected.update((current) => {
      const next = new Set(current);

      for (const row of this.view()) {
        if (checked) {
          next.add(row.key);
        } else {
          next.delete(row.key);
        }
      }

      return next;
    });
    this.emitSelection();
  }

  private emitSelection(): void {
    this.selectionChange.emit([...this.selected()]);
  }

  private keyOf(row: unknown): unknown {
    const key = this.rowKey();

    return key ? (row as Record<string, unknown>)[key] : row;
  }

  private headClass(column: TableColumn): string {
    return `px-6 py-3 font-medium ${column.align === 'right' ? 'text-right' : 'text-left'}`;
  }

  private cell(row: unknown, column: TableColumn): CellView {
    const value = (row as Record<string, unknown>)[column.key];
    const empty = value === null || value === undefined || value === '';
    const positive = !empty && Number(value) > 0;
    const tone = column.positiveClass && positive ? column.positiveClass : '';
    const align = column.align === 'right' ? 'text-right' : 'text-left';
    const amount =
      column.format === 'currency' && Number.isFinite(Number(value)) ? Number(value) : null;
    const date = column.format === 'date' && !empty ? this.parseDate(value) : null;

    return {
      column,
      class: `px-6 py-4 whitespace-nowrap ${align} ${column.class ?? ''} ${tone}`,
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
