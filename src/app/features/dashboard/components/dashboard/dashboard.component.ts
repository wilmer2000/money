import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DashboardService } from '../../services/dashboard.service';
import { Container } from '../../../../shared/components/container/container.component';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe, Container],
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

  cards = computed(() => [
    {
      title: 'Ingresos',
      value: this.dashboardService.income(),
      description: 'Total acreditado',
      class: 'text-green-600',
    },
    {
      title: 'Egresos',
      value: this.dashboardService.expenses(),
      description: 'Total debitado',
      class: 'text-red-600',
    },
    {
      title: 'Balance',
      value: this.dashboardService.balance(),
      description: 'Ingresos menos egresos',
      class: this.dashboardService.balance() < 0 ? 'text-red-600' : 'text-primary',
    },
  ]);
}
