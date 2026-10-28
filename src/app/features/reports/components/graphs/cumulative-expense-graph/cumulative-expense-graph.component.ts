import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { ReportsService } from '../../../services/reports.service';

@Component({
  selector: 'app-cumulative-expense-graph',
  imports: [Chart],
  template: `
    <div class="flex flex-col gap-3">
      <div class="flex flex-row flex-wrap items-end justify-between gap-4 md:flex-nowrap">
        <p class="text-md font-semibold text-text-muted">Gasto acumulado por mes</p>
        <label class="flex flex-row items-center gap-2 text-sm text-text-muted">
          Meses
          <input
            type="number"
            min="1"
            max="24"
            class="input w-20"
            [value]="cumulativeMonths()"
            (input)="setCumulativeMonths($event)"
            aria-label="Cantidad de meses a comparar"
          />
        </label>
      </div>
      <app-chart
        type="line"
        [data]="cumulative()"
        title="Gasto acumulado por mes"
        legend="show"
        [stacked]="'grouped'"
        [axis]="{ title: 'Gasto acumulado', format: 'currency' }"
      />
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
export class CumulativeExpenseGraph {
  private readonly reports = inject(ReportsService);

  cumulativeMonths = signal(6);
  cumulative = computed(() => this.reports.cumulativeExpense(this.cumulativeMonths()));

  setCumulativeMonths(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);

    this.cumulativeMonths.set(Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 6);
  }
}
