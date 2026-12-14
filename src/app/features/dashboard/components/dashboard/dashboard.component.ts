import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { dateOnly } from '../../../../core/utils/date.util';
import type {
  MonthOptions,
  MonthSelection,
} from '../../../../core/components/form/month/month.component';
import { Month } from '../../../../core/components/form/month/month.component';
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
    Month,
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

  private readonly selectedYear = signal(new Date().getFullYear());

  // Months are limited to actual data: the first year starts at its first month with
  // data and the last year ends at its last one; years run newest first.
  monthOptions = computed<MonthOptions>(() => {
    const bounds = this.dashboardService.bounds();

    if (!bounds) {
      return { months: [], years: [] };
    }

    const minYear = Number(bounds.min.slice(0, 4));
    const maxYear = Number(bounds.max.slice(0, 4));
    const year = this.selectedYear();
    const from = year === minYear ? Number(bounds.min.slice(5, 7)) : 1;
    const to = year === maxYear ? Number(bounds.max.slice(5, 7)) : 12;

    return {
      months: Array.from({ length: to - from + 1 }, (_, i) => from + i),
      years: Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i),
    };
  });

  setSelection({ month, year }: MonthSelection): void {
    this.selectedYear.set(year);
    this.dashboardService.range.set({
      from: dateOnly(new Date(year, month - 1, 1)),
      to: dateOnly(new Date(year, month, 0)),
    });
  }
}
