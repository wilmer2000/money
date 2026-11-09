import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { parseAmount } from '../../../../core/utils/amount.util';
import { inRange } from '../../../../shared/utils/dates.util';
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { DashboardService } from '../../services/dashboard.service';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-cards-uyu-widget',
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <span class="text-2xl font-semibold text-primary">{{ uyu(cardsUyu()) }}</span>
      <p class="text-sm text-text-muted">{{ description }}</p>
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
export class CardsUyuWidget extends WidgetBase {
  private readonly dashboard = inject(DashboardService);
  private readonly creditCards = inject(CreditCardService);

  protected readonly cardsUyu = computed(() =>
    this.creditCards
      .creditCards()
      .filter((card) => inRange(card.date, this.dashboard.range()))
      .reduce((total, card) => total + parseAmount(card.amountUyu), 0),
  );

  readonly title = 'Cards UYU';
  readonly description = 'Total uruguai card';
}
