import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { Chart } from '../../../../../core/components/chart/chart.component';
import { GeneralReportService } from '../../../services/general-report.service';
import type { AmountField, GroupBy } from '../../../services/general-report.service';

@Component({
  selector: 'app-general-report-graph',
  imports: [Chart],
  template: `
    <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <label class="block sm:w-56">
        <span class="label">Monto</span>
        <select
          class="select cursor-pointer"
          [value]="field()"
          aria-label="Débito o crédito"
          (change)="setField($event)"
        >
          <option value="debit">Débito</option>
          <option value="credit">Crédito</option>
        </select>
      </label>

      <div class="flex gap-2" role="group" aria-label="Agrupar por">
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="groupBy() === 'month'"
          [class.btn-secondary]="groupBy() !== 'month'"
          [attr.aria-pressed]="groupBy() === 'month'"
          (click)="groupBy.set('month')"
        >
          Por mes
        </button>
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="groupBy() === 'year'"
          [class.btn-secondary]="groupBy() !== 'year'"
          [attr.aria-pressed]="groupBy() === 'year'"
          (click)="groupBy.set('year')"
        >
          Por año
        </button>
      </div>
    </div>

    <app-chart
      type="bar"
      [data]="data()"
      [title]="field() === 'debit' ? 'Débito por período' : 'Crédito por período'"
      legend="hide"
      [axis]="{ title: field() === 'debit' ? 'Débito' : 'Crédito', format: 'currency' }"
    />
  `,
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

  groupBy = signal<GroupBy>('month');
  field = signal<AmountField>('debit');
  readonly data = this.generalReportService.data;

  constructor() {
    effect(() => {
      this.generalReportService.getData(this.groupBy(), this.field());
    });
  }

  setField(event: Event): void {
    this.field.set((event.target as HTMLSelectElement).value as AmountField);
  }
}
