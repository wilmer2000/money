import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { ReportsService } from '../../../services/reports.service';

@Component({
  selector: 'app-monthly-average-graph',
  imports: [Chart],
  template: `
    <div>
      <p class="text-md font-semibold text-text-muted">Gasto mensual y media móvil de 3 meses</p>
      <app-chart
        type="line"
        [data]="monthlyWithAverage()"
        title="Gasto mensual y media móvil de 3 meses"
        legend="show"
        [stacked]="'grouped'"
        [axis]="{ title: 'Monto', format: 'currency' }"
      />
      <p class="mt-2 text-xs text-text-muted">
        La media móvil usa el mes actual y los dos anteriores; los dos primeros meses no tienen
        valor.
      </p>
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
export class MonthlyAverageGraph {
  private readonly reports = inject(ReportsService);

  monthlyWithAverage = this.reports.monthlyWithAverage;
}
