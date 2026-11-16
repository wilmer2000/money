import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { GeneralReportService } from '../../../services/general-report.service';
import { Filters } from '../../../../../core/components/filters/filters.component';
import { TRANSACTION_FILTERS } from '../../../../transactions/filters/transactions.filter';

@Component({
  selector: 'app-general-report-graph',
  imports: [Chart, Filters],
  templateUrl: './general-report-graph.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeneralReportGraph {
  private readonly generalReportService = inject(GeneralReportService);
  filters = TRANSACTION_FILTERS();

  data = this.generalReportService.chartData;

  readonly average = computed(() => {
    const values = this.data()
      .map((item) => item.value)
      .filter((value): value is number => value !== null && value !== 0);

    return values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : undefined;
  });

  constructor() {
    this.generalReportService.getData({});
  }

  setFilters(selection: Record<string, string[]>): void {
    this.generalReportService.getData(selection);
  }
}
