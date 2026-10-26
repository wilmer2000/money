import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { ReportsService } from '../../../services/reports.service';

@Component({
  selector: 'app-totals-graph',
  imports: [Chart],
  template: `
    <div>
      <p class="text-md font-semibold text-text-muted">Totales por periodos</p>
      <app-chart type="bar" [data]="totals()" title="Totales por periodos" legend="hide" />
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
export class TotalsGraph {
  private readonly reports = inject(ReportsService);

  totals = this.reports.totals;
}
