import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { GeneralReportService } from '../../../services/general-report.service';
import { AmountField, GroupBy } from '../../../../../shared/types/common.type';


@Component({
  selector: 'app-general-report-graph',
  imports: [Chart],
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

  groupBy = signal<GroupBy>('month');
  field = signal<AmountField>('debit');
  readonly data = this.generalReportService.data;

  constructor() {
    effect(() => {
      this.generalReportService.getData(this.groupBy(), this.field());
    });
  }

  setField(event: Event): void {
    this.field.set((event.target as HTMLSelectElement).value as AmountField);
  }
}
