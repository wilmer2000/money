import { DashboardService } from '../../../dashboard/services/dashboard.service';
import { Chart } from '../../../../core/components/chart/chart.component';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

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
  private readonly dashboard = inject(DashboardService);

  totals = computed(() => [
    { label: 'Income', color: 'hsl(150 70% 50%)', value: this.dashboard.income() },
    { label: 'Expense', color: 'hsl(10 70% 55%)', value: this.dashboard.expenses() },
    { label: 'Balance', color: 'hsl(210 80% 60%)', value: this.dashboard.balance() },
  ]);
}
