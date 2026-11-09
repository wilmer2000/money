import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DashboardService } from '../../services/dashboard.service';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-balance-widget',
  imports: [CurrencyPipe],
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <span
        class="text-2xl font-semibold"
        [class]="dashboard.balance() < 0 ? 'text-red-600' : 'text-primary'"
      >
        {{ dashboard.balance() | currency }}
      </span>
      <p class="text-sm text-text-muted">{{ description }}</p>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      height: 100%;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BalanceWidget extends WidgetBase {
  protected readonly dashboard = inject(DashboardService);

  readonly title = 'Balance';
  readonly description = 'Ingresos menos egresos';
}
