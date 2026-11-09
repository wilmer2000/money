import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { parseAmount } from '../../../../core/utils/amount.util';
import { inRange } from '../../../../shared/utils/dates.util';
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { DashboardService } from '../../services/dashboard.service';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-cards-usd-widget',
  imports: [CurrencyPipe],
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <span class="text-2xl font-semibold text-primary">
        {{ cardsUsd() | currency: 'USD' }}
      </span>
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
export class CardsUsdWidget extends WidgetBase {
  private readonly dashboard = inject(DashboardService);
  private readonly creditCards = inject(CreditCardService);

  protected readonly cardsUsd = computed(() =>
    this.creditCards
      .creditCards()
      .filter((card) => inRange(card.date, this.dashboard.range()))
      .reduce((total, card) => total + parseAmount(card.amountUsd), 0),
  );

  readonly title = 'Cards USD';
  readonly description = 'Total us card';
}
