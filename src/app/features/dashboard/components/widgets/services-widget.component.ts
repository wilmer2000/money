import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CategoriesService } from '../../../categories/services/categories.service';
import { DashboardService } from '../../services/dashboard.service';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-services-widget',
  imports: [CurrencyPipe],
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <div class="grid grid-cols-4 gap-2">
        @for (service of services(); track service.id) {
          <div class="flex items-center gap-3 h-full p-3">
            <span aria-hidden="true" class="text-xl">{{ service.icon }}</span>
            <div class="flex flex-col">
              <span class="text-sm text-text-muted">{{ service.name }}</span>
              <span class="text-sm font-semibold">{{ service.amount | currency }}</span>
            </div>
          </div>
        }
      </div>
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
export class ServicesWidget extends WidgetBase {
  private readonly dashboard = inject(DashboardService);
  private readonly categories = inject(CategoriesService);

  private readonly serviceCategories = ['HOUSING', 'INTERNET', 'UTILITIES', 'HEALTH'];

  protected readonly services = computed(() =>
    this.serviceCategories.map((id) => ({
      id,
      name: this.categories.name(id),
      icon: this.categories.categories().find((category) => category.id === id)?.icon ?? '',
      amount: this.dashboard
        .inRangeTransactions()
        .reduce(
          (total, transaction) => total + (transaction.category === id ? transaction.debit : 0),
          0,
        ),
    })),
  );

  readonly title = 'Servicios';
  readonly description = '';
}
