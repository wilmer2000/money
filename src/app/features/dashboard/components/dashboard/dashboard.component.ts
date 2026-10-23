import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [CurrencyPipe],
  template: `
    <div class="flex flex-col gap-4 p-6 bg-white rounded-2xl shadow-2xl w-full">
      <header class="flex flex-col gap-1">
        <h1 class="text-xl font-semibold text-gray-950">Dashboard</h1>
        <p class="text-sm text-gray-500">Resumen general</p>
      </header>

      <section class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        @for (card of cards(); track card.title) {
          <div class="flex flex-col gap-2 p-6 bg-gray-50 border border-gray-200 rounded-2xl shadow-sm">
            <span class="text-sm font-medium text-gray-500 uppercase tracking-wider">
              {{ card.title }}
            </span>
            <span class="text-2xl font-semibold" [class]="card.class">
              {{ card.value | currency }}
            </span>
            <p class="text-sm text-gray-500">{{ card.description }}</p>
          </div>
        }
      </section>
    </div>
  `,
  styles: `:host { display: block; width: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly dashboardService = inject(DashboardService);

  readonly cards = computed(() => [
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
      class: this.dashboardService.balance() < 0 ? 'text-red-600' : 'text-gray-950',
    },
  ]);
}
