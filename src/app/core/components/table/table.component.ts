import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { parseDate } from '../../utils/date.util';
import { CategoryLabelPipe } from '../../../shared/pipes/category-label.pipe';
import { TypeLabelPipe } from '../../../shared/pipes/type-label.pipe';

export type CellFormat = 'text' | 'date' | 'currency' | 'category' | 'type';

export interface TableColumn {
  key: string;
  label: string;
  format?: CellFormat;
  headClass?: string;
  class?: string;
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
  imports: [CurrencyPipe, DatePipe, CategoryLabelPipe, TypeLabelPipe],
  templateUrl: './table.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Table {
  columns = input.required<TableColumn[]>();
  rows = input<readonly unknown[]>([]);
  selectable = input(false);
  rowKey = input('');

  selectionChange = output<unknown[]>();

  readonly selected = signal<ReadonlySet<unknown>>(new Set());
  headers = computed<HeaderView[]>(() =>
    this.columns().map((column) => ({ column, class: this.headClass(column) })),
  );
  view = computed<RowView[]>(() => {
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
  selectedCount = computed(() => this.selected().size);
  allPageSelected = computed(
    () => this.view().length > 0 && this.view().every((row) => this.selected().has(row.key)),
  );
  somePageSelected = computed(
    () => !this.allPageSelected() && this.view().some((row) => this.selected().has(row.key)),
  );

  toggle(key: unknown): void {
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

  togglePage(event: Event): void {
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
    return `px-6 py-3 font-medium ${column.headClass ?? ''}`;
  }

  private cell(row: unknown, column: TableColumn): CellView {
    const value = (row as Record<string, unknown>)[column.key];
    const empty = value === null || value === undefined || value === '';
    const numeric = Number(value);
    const amount =
      column.format === 'currency' && !empty && Number.isFinite(numeric) ? numeric : null;
    const date = column.format === 'date' && !empty ? parseDate(value) : null;

    return {
      column,
      class: `px-6 py-4 ${column.class ?? ''}`,
      text: empty ? '' : String(value),
      amount,
      date,
    };
  }
}
