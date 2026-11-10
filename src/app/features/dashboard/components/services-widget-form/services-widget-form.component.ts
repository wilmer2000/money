import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { CategoriesService } from '../../../categories/services/categories.service';
import { ServicesWidgetService } from '../../services/services-widget.service';

@Component({
  selector: 'app-services-widget-form',
  template: `
    <ul class="flex flex-col gap-1 max-h-80 overflow-y-auto">
      @for (category of categories.categories(); track category.id) {
        <li>
          <label
            class="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 p-1 hover:bg-surface-muted"
          >
            <input
              class="ml-1"
              type="checkbox"
              [checked]="selected().has(category.id)"
              (change)="toggle(category.id)"
            />
            <span aria-hidden="true" class="text-lg">{{ category.icon }}</span>
            <span class="text-sm">{{ category.name }}</span>
          </label>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServicesWidgetForm {
  private readonly modalService = inject(ModalService);
  private readonly servicesWidget = inject(ServicesWidgetService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  protected readonly categories = inject(CategoriesService);
  protected readonly selected = signal(new Set(this.servicesWidget.categoryIds()));

  constructor() {
    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.servicesWidget.save([...this.selected()]));
  }

  protected toggle(id: string): void {
    this.selected.update((selected) => {
      const next = new Set(selected);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }
}
