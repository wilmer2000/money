import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { DateRange } from '../../../../core/components/form/range-date/range-date.component';
import { RangeDate } from '../../../../core/components/form/range-date/range-date.component';
import { dateOnly } from '../../../../core/utils/date.util';
import { Container } from '../../../../shared/components/container/container.component';
import { DashboardService } from '../../services/dashboard.service';
import { BalanceWidget } from '../widgets/balance-widget.component';
import { CardsUsdWidget } from '../widgets/cards-usd-widget.component';
import { CardsUyuWidget } from '../widgets/cards-uyu-widget.component';
import { ExpensesWidget } from '../widgets/expenses-widget.component';
import { FixedPaymentsWidget } from '../widgets/fixed-payments-widget.component';
import { IncomeWidget } from '../widgets/income-widget.component';
import { ServicesWidget } from '../widgets/services-widget.component';

@Component({
  selector: 'app-dashboard',
  imports: [
    Container,
    RangeDate,
    IncomeWidget,
    ExpensesWidget,
    BalanceWidget,
    CardsUyuWidget,
    CardsUsdWidget,
    ServicesWidget,
    FixedPaymentsWidget,
  ],
  templateUrl: './dashboard.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly dashboardService = inject(DashboardService);

  // DatePipe locale data is English by default; Intl gives the Spanish month name directly.
  // shortcut: date fixed at page load, upgrade to a reactive signal if it must roll over at midnight.
  subtitle = new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(new Date());

  currentMonth = computed(() => {
    const today = new Date();

    return {
      from: dateOnly(new Date(today.getFullYear(), today.getMonth(), 1)),
      to: dateOnly(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
    };
  });

  constructor() {
    this.dashboardService.range.set(this.currentMonth());
  }

  setRange(range: DateRange): void {
    this.dashboardService.range.set(range);
  }
}
