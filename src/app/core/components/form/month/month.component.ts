import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Option } from '../../../../shared/constants/option.interface';
import { Selector } from '../selector/selector.component';

export interface MonthSelection {
  month: number; // 1-12
  year: number;
}

export interface MonthOptions {
  months: number[]; // 1-12
  years: number[];
}

const MONTH = new Intl.DateTimeFormat('es', { month: 'long' });

function monthLabel(month: number): string {
  const name = MONTH.format(new Date(2000, month - 1, 1));

  return name.charAt(0).toUpperCase() + name.slice(1);
}

function defaultOptions(): MonthOptions {
  const year = new Date().getFullYear();

  return {
    months: Array.from({ length: 12 }, (_, i) => i + 1),
    years: Array.from({ length: 11 }, (_, i) => year - i),
  };
}

// Keeps a valid value, or moves it to the nearest bound of the list.
function clamp(value: number, list: number[]): number {
  if (!list.length || list.includes(value)) {
    return value;
  }

  return value > Math.max(...list) ? Math.max(...list) : Math.min(...list);
}

@Component({
  selector: 'app-month',
  imports: [FormsModule, Selector],
  templateUrl: './month.component.html',
  styles: `
    :host {
      display: block;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Month {
  options = input<MonthOptions>(defaultOptions());
  initial = input<MonthSelection | null>(null);
  readonly selectionChange = output<MonthSelection>();

  protected readonly month = signal(0);
  protected readonly year = signal(0);

  protected monthOptions = computed<Option[]>(() =>
    this.options().months.map((month) => ({ id: String(month), label: monthLabel(month) })),
  );
  protected yearOptions = computed<Option[]>(() =>
    this.options().years.map((year) => ({ id: String(year), label: String(year) })),
  );

  private emitted = false;

  constructor() {
    // Inputs are not readable in the constructor body; the first effect run seeds the
    // selection and emits it, later runs re-clamp when options change.
    effect(() => {
      const { months, years } = this.options();

      if (!this.emitted) {
        const today = new Date();
        const initial = this.initial() ?? {
          month: today.getMonth() + 1,
          year: today.getFullYear(),
        };

        this.emitted = true;
        this.month.set(clamp(initial.month, months));
        this.year.set(clamp(initial.year, years));
        this.emit();

        return;
      }

      const month = clamp(this.month(), months);
      const year = clamp(this.year(), years);

      if (month !== this.month() || year !== this.year()) {
        this.month.set(month);
        this.year.set(year);
        this.emit();
      }
    });
  }

  setMonth(value: string): void {
    this.month.set(Number(value));
    this.emit();
  }

  setYear(value: string): void {
    this.year.set(Number(value));
    this.emit();
  }

  private emit(): void {
    this.selectionChange.emit({ month: this.month(), year: this.year() });
  }
}
