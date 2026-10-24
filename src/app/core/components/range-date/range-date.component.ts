import { ChangeDetectionStrategy, Component, computed, output, signal } from '@angular/core';

export interface DateRange {
  from: string;
  to: string;
}

@Component({
  selector: 'app-range-date',
  template: `
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start">
      <label class="block sm:w-44">
        <span class="label">Desde</span>
        <input
          type="date"
          class="input"
          [class.input-error]="invalid()"
          [max]="to()"
          [value]="from()"
          (input)="setValue('from', $event)"
          aria-label="Fecha desde"
        />
      </label>
      <label class="block sm:w-44">
        <span class="label">Hasta</span>
        <input
          type="date"
          class="input"
          [class.input-error]="invalid()"
          [min]="from()"
          [value]="to()"
          (input)="setValue('to', $event)"
          aria-label="Fecha hasta"
        />
      </label>
      @if (hasRange()) {
        <button type="button" class="btn btn-secondary btn-sm sm:mt-7" (click)="clear()">
          Limpiar
        </button>
      }
      @if (invalid()) {
        <p class="text-sm text-red-600 sm:mt-8" role="alert">
          La fecha final debe ser mayor o igual a la inicial.
        </p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RangeDate {
  from = signal('');
  to = signal('');
  readonly rangeChange = output<DateRange>();

  invalid = computed(
    () => this.from() !== '' && this.to() !== '' && this.from() > this.to(),
  );
  hasRange = computed(() => this.from() !== '' || this.to() !== '');

  setValue(key: keyof DateRange, event: Event): void {
    const value = (event.target as HTMLInputElement).value;

    this[key].set(value);

    if (!this.invalid()) {
      this.emit();
    }
  }

  clear(): void {
    this.from.set('');
    this.to.set('');
    this.emit();
  }

  private emit(): void {
    this.rangeChange.emit({ from: this.from(), to: this.to() });
  }
}
