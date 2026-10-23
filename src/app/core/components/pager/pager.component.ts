import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pager',
  imports: [],
  template: `
    <nav class="flex flex-row gap-1 items-center justify-center">
      <button
        type="button"
        class="flex h-9 mr-1 justify-center items-center px-2 rounded-md text-sm font-medium"
        [class]="
          current() === 0
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-gray-500 cursor-pointer hover:bg-gray-100 transition'
        "
        [disabled]="current() === 0"
        (click)="go(current() - 1)"
      >
        <span class="mr-1">&larr;</span> Previous
      </button>

      @for (page of visiblePages(); track page) {
        <button
          type="button"
          class="flex w-9 h-9 justify-center items-center rounded-md text-sm font-medium"
          [class]="
            page === current()
              ? 'bg-blue-600 text-white'
              : 'text-gray-500 cursor-pointer hover:bg-gray-100 transition'
          "
          (click)="go(page)"
        >
          {{ page + 1 }}
        </button>
      }

      <button
        type="button"
        class="flex h-9 mr-1 justify-center items-center px-2 rounded-md text-sm font-medium"
        [class]="
          current() === pages() - 1
            ? 'text-gray-300 cursor-not-allowed'
            : 'text-gray-500 cursor-pointer hover:bg-gray-100 transition'
        "
        [disabled]="current() === pages() - 1"
        (click)="go(current() + 1)"
      >
        Next <span class="ml-1">&rarr;</span>
      </button>

      <label class="flex flex-row gap-2 items-center ml-2 text-sm text-gray-500">
        <span>Filas</span>
        <select
          class="h-9 px-2 rounded-md border border-gray-200 bg-white text-sm text-gray-600 cursor-pointer hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-blue-500"
          [value]="size()"
          (change)="changeSize($event)"
        >
          @for (option of sizes(); track option) {
            <option [value]="option">{{ option }}</option>
          }
        </select>
      </label>
    </nav>
  `,
  styles: `:host { display: block; width: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pager {
  page = input(0);
  total = input.required<number>();
  size = input(10);
  sizes = input<number[]>([5, 10, 25, 50, 100]);

  pageChange = output<number>();
  sizeChange = output<number>();

  protected pages = computed(() => Math.max(1, Math.ceil(this.total() / Math.max(1, this.size()))));
  protected current = computed(() => Math.min(Math.max(0, this.page()), this.pages() - 1));
  protected visiblePages = computed(() => {
    const windowSize = 5;
    const pages = this.pages();
    const end = Math.min(pages, Math.max(windowSize, this.current() + 3));
    const start = Math.max(0, end - windowSize);

    return Array.from({ length: end - start }, (_, index) => start + index);
  });

  protected go(page: number): void {
    const target = Math.min(Math.max(0, page), this.pages() - 1);

    if (target !== this.current()) {
      this.pageChange.emit(target);
    }
  }

  protected changeSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);

    if (size > 0 && size !== this.size()) {
      this.sizeChange.emit(size);
    }
  }
}
