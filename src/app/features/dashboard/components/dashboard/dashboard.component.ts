import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import type { DateRange } from '../../../../core/components/range-date/range-date.component';
import { RangeDate } from '../../../../core/components/range-date/range-date.component';
import { dateOnly } from '../../../../core/utils/date.util';
import { Container } from '../../../../shared/components/container/container.component';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, Container, RangeDate],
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

  // Uruguay-style grouping: $1.234.567
  uyu(value: number): string {
    return '$' + new Intl.NumberFormat('es-UY', { maximumFractionDigits: 0 }).format(value);
  }

  cards = computed(() => [
    {
      title: 'Ingresos',
      value: this.dashboardService.income(),
      description: 'Total acreditado',
      class: 'text-green-600',
      code: '',
    },
    {
      title: 'Egresos',
      value: this.dashboardService.expenses(),
      description: 'Total debitado',
      class: 'text-red-600',
      code: '',
    },
    {
      title: 'Balance',
      value: this.dashboardService.balance(),
      description: 'Ingresos menos egresos',
      class: this.dashboardService.balance() < 0 ? 'text-red-600' : 'text-primary',
      code: '',
    },
    {
      title: 'Cards UYU',
      value: this.dashboardService.cardsUyu(),
      description: 'Total uruguai card',
      class: 'text-primary',
      code: 'UYU',
    },
    {
      title: 'Cards USD',
      value: this.dashboardService.cardsUsd(),
      description: 'Total us card',
      class: 'text-primary',
      code: 'USD',
    },
  ]);
}
