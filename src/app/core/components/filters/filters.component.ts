import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { Option } from '../../../shared/constants/option.interface';

export interface Filter {
  id: string;
  title: string;
  options: Option[];
  type: 'multi' | 'single';
}

type Selections = Record<string, string[]>;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-filters',
  template: `
    <div class="flex flex-col gap-4">
      @for (filter of filters(); track filter.id) {
        <div class="flex flex-col gap-2">
          <h2 class="text-sm font-semibold text-text-primary mb-1">{{ filter.title }}</h2>
          @for (opt of filter.options; track opt.id) {
            <label
              class="flex gap-2 items-center rounded px-2 py-1 cursor-pointer transition"
              [class.bg-accent-100]="selected(filter.id, opt.id)"
              [class.text-text-primary]="selected(filter.id, opt.id)"
            >
              @if (filter.type === 'multi') {
                <input
                  type="checkbox"
                  class="mr-2"
                  [value]="opt.id"
                  [checked]="selected(filter.id, opt.id)"
                  (change)="update(filter.id, opt.id, $event)"
                />
              } @else {
                <input
                  type="radio"
                  [name]="filter.id"
                  class="mr-2"
                  [value]="opt.id"
                  [checked]="selected(filter.id, opt.id)"
                  (change)="update(filter.id, opt.id, $event)"
                />
              }
              <span class="text-sm text-text-primary">{{ opt.label }}</span>
            </label>
          }
        </div>
      }

      @if (dirty()) {
        <button
          type="button"
          class="btn btn-secondary btn-sm cursor-pointer hover:bg-surface-muted transition"
          (click)="clear()"
        >
          Limpiar
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class Filters {
  filters = input<Filter[]>([]);

  selections = signal<Selections>({});

  readonly selectionChange = output<Selections>();

  defaults = computed(() =>
    this.filters().reduce((acc, filter) => {
      acc[filter.id] = this.normalize(filter);
      return acc;
    }, {} as Selections),
  );

  dirty = computed(() =>
    this.filters().some(
      (filter) =>
        this.key(this.currentSelection(filter.id)) !== this.key(this.defaults()[filter.id]),
    ),
  );

  private normalize(filter: Filter): string[] {
    return filter.options.length ? [filter.options[0].id] : [];
  }

  private currentSelection(filterId: string): string[] {
    return this.selections()[filterId] ?? this.defaults()[filterId];
  }

  selected(filterId: string, optId: string): boolean {
    return this.currentSelection(filterId).includes(optId);
  }

  private key(values: string[]): string {
    return [...values].sort().join('\u0000');
  }

  update(filterId: string, optId: string, event: Event): void {
    const active = (event.target as HTMLInputElement).checked;

    const filter = this.filters().find((candidate) => candidate.id === filterId);
    if (!filter) return;

    const current = this.currentSelection(filterId);
    let updated: string[];

    if (filter.type === 'single') {
      updated = active ? [optId] : current.filter((id) => id !== optId);
    } else if (active) {
      if (current.includes(optId)) return;
      updated = [...current, optId];
    } else {
      updated = current.filter((id) => id !== optId);
    }

    if (this.key(updated) === this.key(current)) return;

    this.selections.update((previous) => ({ ...previous, [filterId]: updated }));

    this.emit();
  }

  clear(): void {
    this.selections.set(this.defaults());
    this.emit();
  }

  private emit(): void {
    this.selectionChange.emit(
      this.filters().reduce((acc, filter) => {
        acc[filter.id] = this.currentSelection(filter.id);
        return acc;
      }, {} as Selections),
    );
  }
}
