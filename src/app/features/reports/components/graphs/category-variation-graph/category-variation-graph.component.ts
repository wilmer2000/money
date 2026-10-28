import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { ReportsService } from '../../../services/reports.service';

@Component({
  selector: 'app-category-variation-graph',
  imports: [Chart],
  template: `
    <div class="flex flex-col gap-3">
      <div class="flex flex-row flex-wrap items-end justify-between gap-4 md:flex-nowrap">
        <div class="flex flex-col gap-1">
          <p class="text-md font-semibold text-text-muted">Variación mensual por categoría</p>
          @if (variation().referenceMonth) {
            <p class="text-xs text-text-muted">
              {{ variation().referenceMonth }} vs {{ variation().previousMonth }}
            </p>
          }
        </div>
        <label class="flex flex-row items-center gap-2 text-sm text-text-muted">
          Mes
          <select
            class="select w-40"
            (change)="setReferenceMonth($event)"
            aria-label="Mes de referencia"
          >
            @for (month of months(); track month) {
              <option [value]="month" [selected]="month === selectedMonth()">{{ month }}</option>
            }
          </select>
        </label>
      </div>
      <app-chart
        type="bar"
        [data]="variation().data"
        title="Variación mensual por categoría"
        legend="hide"
        [axis]="{ title: 'Variación %', format: 'percent' }"
      />
      @if (variation().newCategories.length > 0) {
        <p class="text-xs text-text-muted">
          Categorías nuevas (sin gasto el mes anterior):
          {{ variation().newCategories.join(', ') }}
        </p>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryVariationGraph {
  private readonly reports = inject(ReportsService);

  months = this.reports.months;

  private readonly requestedMonth = signal<string | null>(null);

  selectedMonth = computed(() => {
    const months = this.months();
    const requested = this.requestedMonth();

    if (requested !== null && months.includes(requested)) {
      return requested;
    }

    return months[months.length - 1] ?? '';
  });

  variation = computed(() => this.reports.variationByCategory(this.selectedMonth()));

  setReferenceMonth(event: Event): void {
    this.requestedMonth.set((event.target as HTMLSelectElement).value);
  }
}
