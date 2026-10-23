import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { Table, TableColumn } from '../table/table.component';
import { Pager } from '../pager/pager.component';

@Component({
  selector: 'app-table-pager',
  imports: [Table, Pager],
  template: `
    <div class="flex flex-col gap-4 w-full">
      <app-table
        [columns]="columns()"
        [rows]="pagedRows()"
        [selectable]="selectable()"
        [rowKey]="rowKey()"
        (selectionChange)="selectionChange.emit($event)"
      />
      <app-pager
        [page]="current()"
        [total]="rows().length"
        [size]="pageSize()"
        (pageChange)="page.set($event)"
        (sizeChange)="changeSize($event)"
      />
    </div>
  `,
  styles: `:host { display: block; width: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TablePager {
  columns = input.required<TableColumn[]>();
  rows = input<readonly unknown[]>([]);
  size = input(10);
  selectable = input(false);
  rowKey = input('');

  selectionChange = output<unknown[]>();

  protected page = signal(0);
  protected pageSize = linkedSignal(() => this.size());
  protected pages = computed(() => Math.max(1, Math.ceil(this.rows().length / Math.max(1, this.pageSize()))));
  protected current = computed(() => Math.min(this.page(), this.pages() - 1));
  protected pagedRows = computed(() => {
    const start = this.current() * this.pageSize();
    return this.rows().slice(start, start + this.pageSize());
  });

  protected changeSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(0);
  }
}
