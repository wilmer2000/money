import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { ReportsService } from '../../../services/reports.service';

@Component({
  selector: 'app-monthly-expense-graph',
  imports: [Chart],
  template: `
    <div>
      <p class="text-md font-semibold text-text-muted">Gasto total por mes</p>
      <app-chart
        type="line"
        [data]="monthlyExpense()"
        title="Gasto total por mes"
        legend="hide"
        [axis]="{ title: 'Monto', format: 'currency' }"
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
export class MonthlyExpenseGraph {
  private readonly reports = inject(ReportsService);

  monthlyExpense = this.reports.monthlyExpense;
}
