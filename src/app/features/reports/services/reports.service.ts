import { computed, inject, Injectable, Signal } from '@angular/core';
import { Transaction } from '../../transactions/interfaces/transaction.interface';
import { TransactionsService } from '../../transactions/services/transactions.service';
import { DashboardService } from '../../dashboard/services/dashboard.service';
import { dateOnly } from '../../../core/utils/date.util';
import { ChartData } from '../../../core/components/chart/chart-data.interface';
import { CATEGORY_OPTIONS } from '../../../shared/constants/category.constants';
import { Category } from '../../../shared/enums/category.enum';

export interface CategoryVariation {
  data: ChartData[];
  newCategories: string[];
  referenceMonth: string;
  previousMonth: string;
}

const CATEGORY_LABELS = new Map(CATEGORY_OPTIONS.map((option) => [option.id, option.label]));
const EXPENSE_COLOR = 'hsl(10 70% 55%)';
const AVERAGE_COLOR = 'hsl(210 80% 60%)';
const INCREASE_COLOR = 'hsl(0 72% 56%)';
const DECREASE_COLOR = 'hsl(150 60% 42%)';
const NEUTRAL_COLOR = 'hsl(220 10% 55%)';

const MONTH_COLORS = [
  'hsl(210 80% 60%)',
  'hsl(8 72% 52%)',
  'hsl(150 60% 42%)',
  'hsl(45 80% 48%)',
  'hsl(275 55% 60%)',
  'hsl(190 70% 45%)',
  'hsl(330 60% 58%)',
  'hsl(95 50% 45%)',
  'hsl(20 75% 55%)',
  'hsl(240 50% 62%)',
  'hsl(170 55% 42%)',
  'hsl(300 45% 55%)',
];

function labelFor(category: string): string {
  return CATEGORY_LABELS.get(category) ?? category;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

@Injectable({
  providedIn: 'root',
})
export class ReportsService {
  private readonly transactions: Signal<Transaction[]> = inject(TransactionsService).transactions;
  private readonly dashboard = inject(DashboardService);

  totals = computed(() => [
    { label: 'Income', color: 'hsl(150 70% 50%)', value: this.dashboard.income() },
    { label: 'Expense', color: 'hsl(10 70% 55%)', value: this.dashboard.expenses() },
    { label: 'Balance', color: 'hsl(210 80% 60%)', value: this.dashboard.balance() },
  ]);

  // Expense = debit amount, the same definition used by DashboardService.
  private readonly expenses = computed(() => {
    const byMonth = new Map<string, Map<string, number>>();
    const byMonthDay = new Map<string, Map<number, number>>();

    for (const transaction of this.transactions()) {
      if (!transaction.debit) {
        continue;
      }

      const day = dateOnly(transaction.date);

      if (day === '') {
        continue;
      }

      const month = day.slice(0, 7);
      const category = transaction.category || Category.Uncategorized;
      const monthNumber = Number(day.slice(8, 10));

      if (!byMonth.has(month)) {
        byMonth.set(month, new Map());
        byMonthDay.set(month, new Map());
      }

      const categories = byMonth.get(month)!;
      categories.set(category, (categories.get(category) ?? 0) + transaction.debit);

      const days = byMonthDay.get(month)!;
      days.set(monthNumber, (days.get(monthNumber) ?? 0) + transaction.debit);
    }

    return { byMonth, byMonthDay };
  });

  // Months with at least one expense, sorted chronologically (YYYY-MM).
  months = computed(() => [...this.expenses().byMonth.keys()].sort());

  // Continuous month series: months without movements are filled with 0.
  monthlyExpense = computed<ChartData[]>(() => {
    const months = this.months();

    if (months.length === 0) {
      return [];
    }

    const byMonth = this.expenses().byMonth;
    const range = this.monthSequence(months[0], months[months.length - 1]);

    return range.map((month) => ({
      label: month,
      color: EXPENSE_COLOR,
      value: this.total(byMonth.get(month)),
    }));
  });

  // Stacked bars per month. Categories are only those with spending in the
  // period, ordered globally from highest to lowest total so the stack order
  // stays stable between months.
  expenseByCategory = computed<ChartData[]>(() => {
    const months = this.months();

    if (months.length === 0) {
      return [];
    }

    const byMonth = this.expenses().byMonth;
    const totals = new Map<string, number>();

    for (const categories of byMonth.values()) {
      for (const [category, value] of categories) {
        totals.set(category, (totals.get(category) ?? 0) + value);
      }
    }

    const categories = [...totals.entries()]
      .filter(([, total]) => total > 0)
      .sort(([leftCategory, left], [rightCategory, right]) => right - left)
      .map(([category]) => category);

    const range = this.monthSequence(months[0], months[months.length - 1]);

    return range.flatMap((month) =>
      categories.map((category) => ({
        label: month,
        series: labelFor(category),
        color: this.categoryColor(category),
        value: round(byMonth.get(month)?.get(category) ?? 0),
      })),
    );
  });

  // One line per month, cumulative expense from day 1 to each day of the
  // month. Short months and the current month (up to today) end with null so
  // the lines do not run past their available days.
  cumulativeExpense(count = 6): ChartData[] {
    const months = this.lastMonths(count);

    if (months.length === 0) {
      return [];
    }

    const byMonthDay = this.expenses().byMonthDay;
    const currentMonth = this.monthKey(new Date());
    const today = new Date().getDate();
    const labels = Array.from({ length: 31 }, (_, index) => String(index + 1));

    return months.flatMap((month, index) => {
      const [year, monthNumber] = month.split('-').map(Number);
      const daysInMonth = new Date(year, monthNumber, 0).getDate();
      const limit = month === currentMonth ? Math.min(today, daysInMonth) : daysInMonth;
      const days = byMonthDay.get(month);
      const color = MONTH_COLORS[index % MONTH_COLORS.length];
      let cumulative = 0;

      return labels.map((label, position) => {
        const day = position + 1;

        if (day > limit) {
          return { label, series: month, color, value: null };
        }

        cumulative += days?.get(day) ?? 0;

        return { label, series: month, color, value: round(cumulative) };
      });
    });
  }

  // Monthly expense plus its trailing 3-month moving average. The first two
  // months have no average (null), since a full 3-month window is required.
  monthlyWithAverage = computed<ChartData[]>(() => {
    const monthly = this.monthlyExpense();

    return monthly.flatMap((point, index) => {
      const window = monthly.slice(Math.max(0, index - 2), index + 1);
      const average =
        index < 2
          ? null
          : round(window.reduce((sum, item) => sum + (item.value ?? 0), 0) / window.length);

      return [
        {
          label: point.label,
          series: 'Gasto mensual',
          color: EXPENSE_COLOR,
          value: point.value,
        },
        {
          label: point.label,
          series: 'Media móvil (3 meses)',
          color: AVERAGE_COLOR,
          value: average,
          dashed: true,
        },
      ];
    });
  });

  // Percentage change against the previous calendar month. A category with no
  // previous spending gets null instead of Infinity, and is reported in
  // `newCategories` so the UI can list it.
  variationByCategory(referenceMonth: string): CategoryVariation {
    const byMonth = this.expenses().byMonth;
    const previousMonth = this.previousMonth(referenceMonth);
    const current = byMonth.get(referenceMonth) ?? new Map<string, number>();
    const previous = byMonth.get(previousMonth) ?? new Map<string, number>();

    const categories = [...new Set([...current.keys(), ...previous.keys()])]
      .filter(
        (category) => (current.get(category) ?? 0) !== 0 || (previous.get(category) ?? 0) !== 0,
      )
      .sort(
        (left, right) =>
          (current.get(right) ?? 0) - (current.get(left) ?? 0) ||
          labelFor(left).localeCompare(labelFor(right)),
      );

    const data = categories.map((category) => {
      const currentValue = current.get(category) ?? 0;
      const previousValue = previous.get(category) ?? 0;
      const value =
        previousValue === 0 ? null : round(((currentValue - previousValue) / previousValue) * 100);

      return {
        label: labelFor(category),
        color: value === null ? NEUTRAL_COLOR : value >= 0 ? INCREASE_COLOR : DECREASE_COLOR,
        value,
      };
    });

    return {
      data,
      newCategories: categories
        .filter((category) => (previous.get(category) ?? 0) === 0)
        .map(labelFor),
      referenceMonth,
      previousMonth,
    };
  }

  private total(values: Map<string, number> | undefined): number {
    let total = 0;

    if (values) {
      for (const value of values.values()) {
        total += value;
      }
    }

    return round(total);
  }

  private categoryColor(category: string): string {
    const index = CATEGORY_OPTIONS.findIndex((option) => option.id === category);
    const seed =
      index >= 0
        ? index
        : [...category].reduce((hash, character) => hash + character.charCodeAt(0), 0);
    const hue = (seed * 137.508 + 8) % 360;

    return `hsl(${hue.toFixed(1)} 65% 52%)`;
  }

  private lastMonths(count: number): string[] {
    const months = this.months();

    if (months.length === 0) {
      return [];
    }

    const [year, month] = months[months.length - 1].split('-').map(Number);
    const end = new Date(year, month - 1, 1);
    const start = new Date(year, month - 1 - (Math.max(1, count) - 1), 1);

    return this.monthSequence(this.monthKey(start), this.monthKey(end));
  }

  private monthSequence(start: string, end: string): string[] {
    const [startYear, startMonth] = start.split('-').map(Number);
    const [endYear, endMonth] = end.split('-').map(Number);

    if ([startYear, startMonth, endYear, endMonth].some((value) => !Number.isFinite(value))) {
      return [];
    }

    const months: string[] = [];
    let year = startYear;
    let month = startMonth;

    while (year < endYear || (year === endYear && month <= endMonth)) {
      months.push(`${year}-${String(month).padStart(2, '0')}`);
      month += 1;

      if (month > 12) {
        month = 1;
        year += 1;
      }
    }

    return months;
  }

  private previousMonth(month: string): string {
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return '';
    }

    const [year, monthNumber] = month.split('-').map(Number);
    const previous = new Date(year, monthNumber - 2, 1);

    return this.monthKey(previous);
  }

  private monthKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }
}
