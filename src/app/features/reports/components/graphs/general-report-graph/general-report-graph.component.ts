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
import { transactionFilters } from '../../../../transactions/filters/transactions.filter';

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

  readonly data = this.generalReportService.data;

  groupBy = signal<GroupBy>('month');
  field = signal<AmountField>('debit');
  category = signal('');
  filters = transactionFilters();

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
