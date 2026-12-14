import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Chart } from '../../../../core/components/chart/chart.component';
import { ChartData } from '../../../../core/components/chart/chart-data.interface';
import { ModalService } from '../../../../core/services/modal.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { DashboardService } from '../../services/dashboard.service';
import { ServicesWidgetService } from '../../services/services-widget.service';
import { ServicesWidgetForm } from '../services-widget-form/services-widget-form.component';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-services-widget',
  imports: [CurrencyPipe, Chart],
  templateUrl: './services-widget.component.html',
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
  private readonly dashboardService = inject(DashboardService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly modalService = inject(ModalService);
  private readonly servicesWidgetService = inject(ServicesWidgetService);

  readonly title = 'Servicios';
  readonly description = '';

  protected readonly services = computed(() => {
    const totalIncome = this.dashboardService.income();
    const servicesList = this.servicesWidgetService.categoryIds().flatMap((id) => {
      const category = this.categoriesService.categories().find((current) => current.id === id);
      if (!category) {
        return [];
      }
      const amount = this.dashboardService
        .inRangeTransactions()
        .reduce(
          (total, transaction) =>
            total + (transaction.category === id ? Math.abs(transaction.debit) : 0),
          0,
        );
      return [
        {
          id,
          name: category.name,
          icon: category.icon,
          amount,
          percent: totalIncome ? Math.round((amount / totalIncome) * 100) : 0,
        },
      ];
    });
    // Ordenar por monto ascendente
    return servicesList.sort((a, b) => a.amount - b.amount);
  });

  // Mismo orden que el listado: el color del punto coincide con la porción de la torta
  protected readonly chartData = computed<ChartData[]>(() => {
    const services = this.services();
    const listed = services.reduce((total, service) => total + service.amount, 0);
    const expenses = this.dashboardService.expenses();

    return [
      ...services.map((service, index) => ({
        label: service.name,
        value: service.amount,
        color: `hsl(${(index * 360) / services.length} 65% 55%)`,
      })),
      { label: 'Otros', value: Math.max(expenses - listed, 0), color: 'hsl(0 0% 60%)' },
      {
        label: 'Restante',
        value: Math.max(this.dashboardService.income() - expenses, 0),
        color: 'hsl(145 65% 45%)',
      },
    ];
  });

  openForm(): void {
    this.modalService.open({
      title: 'Editar servicios',
      subtitle: 'Elegí las categorías a mostrar.',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      okLabel: 'Guardar',
      component: ServicesWidgetForm,
    });
  }
}
