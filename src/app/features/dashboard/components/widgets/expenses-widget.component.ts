import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DashboardService } from '../../services/dashboard.service';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-expenses-widget',
  imports: [CurrencyPipe],
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <span class="text-2xl font-semibold text-red-600">{{ dashboard.expenses() | currency }}</span>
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
export class ExpensesWidget extends WidgetBase {
  protected readonly dashboard = inject(DashboardService);

  readonly title = 'Egresos';
  readonly description = 'Total debitado';
}
