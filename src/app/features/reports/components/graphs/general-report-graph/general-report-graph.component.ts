import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { GeneralReportService } from '../../../services/general-report.service';
import { AmountField, GroupBy } from '../../../../../shared/types/common.type';
import { Filters } from '../../../../../core/components/filters/filters.component';
import type { Filter } from '../../../../../core/components/filters/filters.component';
import { CategoriesService } from '../../../../categories/services/categories.service';

@Component({
  selector: 'app-general-report-graph',
  imports: [Chart, Filters],
  templateUrl: './general-report-graph.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeneralReportGraph {
  private readonly generalReportService = inject(GeneralReportService);
  private readonly categories = inject(CategoriesService);

  groupBy = signal<GroupBy>('month');
  field = signal<AmountField>('debit');
  category = signal('');
  readonly data = this.generalReportService.data;

  readonly filtersConfig = computed<Filter[]>(() => [
    {
      id: 'field',
      title: 'Monto',
      options: [
        { id: 'debit', label: 'Débito' },
        { id: 'credit', label: 'Crédito' },
      ],
      type: 'single',
    },
    {
      id: 'category',
      title: 'Categoría',
      options: [
        { id: 'all', label: 'Todas' },
        ...this.categories.categories().map((category) => ({
          id: category.id,
          label: category.name,
        })),
      ],
      type: 'single',
    },
  ]);

  // Average of the visible bars, ignoring empty periods.
  readonly average = computed(() => {
    const values = this.data()
      .map((item) => item.value)
      .filter((value): value is number => value !== null && value !== 0);

    return values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : undefined;
  });

  constructor() {
    effect(() => {
      this.generalReportService.getData(this.groupBy(), this.field(), this.category());
    });
  }

  setFilters(selection: Record<string, string[]>): void {
    const field = selection['field']?.[0] ?? 'debit';
    const category = selection['category']?.[0] ?? 'all';

    this.field.set(field as AmountField);
    this.category.set(category === 'all' ? '' : category);
  }
}
