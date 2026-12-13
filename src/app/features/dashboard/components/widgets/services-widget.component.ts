import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ModalService } from '../../../../core/services/modal.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { DashboardService } from '../../services/dashboard.service';
import { ServicesWidgetService } from '../../services/services-widget.service';
import { ServicesWidgetForm } from '../services-widget-form/services-widget-form.component';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-services-widget',
  imports: [CurrencyPipe],
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{
          title
        }}</span>
        <button
          type="button"
          aria-label="Editar servicios"
          class="cursor-pointer rounded px-2 text-lg text-accent-600 hover:bg-surface-muted"
          (click)="openForm()"
        >
          ✏️
        </button>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        @for (service of services(); track service.id) {
          <div class="flex items-center gap-3 h-full">
            <span aria-hidden="true" class="text-xl">{{ service.icon }}</span>
            <div class="flex flex-col">
              <p class="text-sm text-text-muted truncate">
                {{ service.name }}
              </p>
              <span class="text-sm font-semibold"
                >{{ service.amount | currency }} · {{ service.percent }}%</span
              >
            </div>
          </div>
        } @empty {
          <p class="text-sm text-text-muted">Sin servicios.</p>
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
  private readonly modal = inject(ModalService);
  private readonly servicesWidget = inject(ServicesWidgetService);

  protected readonly services = computed(() => {
    const totalExpenses = this.dashboard.expenses();
    const servicesList = this.servicesWidget.categoryIds().flatMap((id) => {
      const category = this.categories.categories().find((current) => current.id === id);
      if (!category) {
        return [];
      }
      const amount = this.dashboard
        .inRangeTransactions()
        .reduce(
          (total, transaction) => total + (transaction.category === id ? transaction.debit : 0),
          0,
        );
      return [
        {
          id,
          name: category.name,
          icon: category.icon,
          amount,
          percent: totalExpenses ? Math.round((amount / totalExpenses) * 100) : 0,
        },
      ];
    });
    // Ordenar por monto ascendente
    return servicesList.sort((a, b) => a.amount - b.amount);
  });

  readonly title = 'Servicios';
  readonly description = '';

  openForm(): void {
    this.modal.open({
      title: 'Editar servicios',
      subtitle: 'Elegí las categorías a mostrar.',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      okLabel: 'Guardar',
      component: ServicesWidgetForm,
    });
  }
}
