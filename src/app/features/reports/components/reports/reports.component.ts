import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GeneralReportGraph } from '../graphs/general-report-graph/general-report-graph.component';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [GeneralReportGraph],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reports {}
