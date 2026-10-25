import { DashboardService } from '../../../dashboard/services/dashboard.service';
import { Chart } from '../../../../core/components/chart/chart.component';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

@Component({
  selector: 'app-reports',
  template: `
    <div class="card flex flex-col gap-4 p-6 w-full">
      <header class="flex flex-col gap-1">
        <h1 class="text-xl font-semibold text-text-primary">Reportes</h1>
        <p class="text-sm text-text-muted">Totales per period</p>
      </header>

      <app-chart type="bar" [data]="totals()" title="Movements" legend="hide"></app-chart>
    </div>
  `,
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
