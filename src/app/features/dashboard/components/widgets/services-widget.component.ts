import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { WidgetBase } from './widget-base.component';

@Component({
  selector: 'app-services-widget',
  imports: [CurrencyPipe],
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{ title }}</span>
      <div class="grid grid-cols-4 gap-2">
        @for (service of dashboard.services(); track service.id) {
          <div class="flex items-center gap-3 h-full p-3">
            <span aria-hidden="true" class="text-xl">{{ service.icon }}</span>
            <div class="flex flex-col">
              <span class="text-sm text-text-muted">{{ service.name }}</span>
              <span class="text-sm font-semibold">{{ service.amount | currency }}</span>
            </div>
          </div>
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
  readonly title = 'Servicios';
  readonly description = '';
}
