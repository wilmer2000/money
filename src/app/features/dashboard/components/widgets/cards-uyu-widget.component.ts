import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-cards-uyu-widget',
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <span class="text-2xl font-semibold text-primary">{{ uyu(dashboard.cardsUyu()) }}</span>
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
  readonly title = 'Cards UYU';
  readonly description = 'Total uruguai card';
}
