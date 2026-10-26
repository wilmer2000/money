import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { ReportsService } from '../../../services/reports.service';

@Component({
  selector: 'app-expenses-by-category-graph',
  imports: [Chart],
  template: `
    <div>
      <p class="text-md font-semibold text-text-muted">Gasto por mes y categoría</p>
      <app-chart
        type="bar"
        [data]="expenseByCategory()"
        title="Gasto por mes y categoría"
        legend="show"
        [stacked]="true"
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
export class ExpensesByCategoryGraph {
  private readonly reports = inject(ReportsService);

  expenseByCategory = this.reports.expenseByCategory;
}
