import { inject } from '@angular/core';
import { DashboardService } from '../../services/dashboard.service';

// Shared state and formatting for the dashboard widgets.
export abstract class WidgetBase {
  protected readonly dashboard = inject(DashboardService);

  abstract readonly title: string;
  abstract readonly description: string;

  // Uruguay-style grouping: $1.234.567
  protected uyu(value: number): string {
    return '$' + new Intl.NumberFormat('es-UY', { maximumFractionDigits: 0 }).format(value);
  }
}
