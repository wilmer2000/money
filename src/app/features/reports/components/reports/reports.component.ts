import { Chart } from '../../../../core/components/chart/chart.component';
import { ReportsService } from '../../services/reports.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Chart],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reports {
  private readonly reports = inject(ReportsService);

  totals = this.reports.totals;
  months = this.reports.months;
  monthlyExpense = this.reports.monthlyExpense;
  expenseByCategory = this.reports.expenseByCategory;
  monthlyWithAverage = this.reports.monthlyWithAverage;

  cumulativeMonths = signal(6);
  cumulative = computed(() => this.reports.cumulativeExpense(this.cumulativeMonths()));

  private readonly requestedMonth = signal<string | null>(null);

  selectedMonth = computed(() => {
    const months = this.months();
    const requested = this.requestedMonth();

    if (requested !== null && months.includes(requested)) {
      return requested;
    }

    return months[months.length - 1] ?? '';
  });

  variation = computed(() => this.reports.variationByCategory(this.selectedMonth()));

  setCumulativeMonths(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);

    this.cumulativeMonths.set(Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 6);
  }

  setReferenceMonth(event: Event): void {
    this.requestedMonth.set((event.target as HTMLSelectElement).value);
  }
}
