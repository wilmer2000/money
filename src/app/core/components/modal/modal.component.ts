import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  output,
  ViewContainerRef,
  viewChild,
} from '@angular/core';
import { ModalAction, ModalEvent, ModalService, ModalType } from '../../services/modal.service';

const TONES: Record<ModalType, { icon: string; title: string; iconClass: string }> = {
  error: { icon: '✕', title: 'text-red-600', iconClass: 'bg-red-100 text-red-600' },
  warning: { icon: '!', title: 'text-amber-600', iconClass: 'bg-amber-100 text-amber-600' },
  success: { icon: '✓', title: 'text-green-600', iconClass: 'bg-green-100 text-green-600' },
  info: { icon: 'i', title: 'text-blue-600', iconClass: 'bg-blue-100 text-blue-600' },
};

@Component({
  selector: 'app-modal',
  imports: [],
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (modal(); as state) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4"
        (click)="trigger('close')"
      >
        <div
          class="flex flex-col gap-4 w-full max-w-lg p-6 bg-white rounded-2xl shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <header class="flex flex-row gap-3 items-start">
            <span
              class="flex w-9 h-9 shrink-0 justify-center items-center rounded-full text-lg font-bold"
              [class]="tone().iconClass"
            >
              {{ tone().icon }}
            </span>
            <div class="flex flex-col gap-1">
              <h2 class="text-lg font-semibold" [class]="tone().title">{{ state.title }}</h2>
              @if (state.subtitle) {
                <p class="text-sm text-gray-500">{{ state.subtitle }}</p>
              }
            </div>
          </header>

          <div class="flex flex-col gap-4">
            <ng-content />
            <ng-container #host />
          </div>

          <footer class="flex flex-row justify-end gap-2">
            @if (state.buttons.backButton) {
              <button
                type="button"
                class="h-9 px-4 rounded-md text-sm font-medium cursor-pointer bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
                (click)="trigger('back')"
              >
                Volver
              </button>
            }
            @if (state.buttons.closeButton) {
              <button
                type="button"
                class="h-9 px-4 rounded-md text-sm font-medium cursor-pointer bg-gray-100 text-gray-600 hover:bg-gray-200 transition"
                (click)="trigger('close')"
              >
                Cerrar
              </button>
            }
            @if (state.buttons.okButton) {
              <button
                type="button"
                class="h-9 px-4 rounded-md text-sm font-medium cursor-pointer bg-blue-600 text-white hover:bg-blue-700 transition"
                (click)="trigger('ok')"
              >
                Aceptar
              </button>
            }
          </footer>
        </div>
      </div>
    }
  `,
  styles: `:host { display: block; width: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Modal {
  protected readonly service = inject(ModalService);
  protected readonly modal = this.service.modal;

  readonly closed = output<number>();
  readonly action = output<ModalEvent>();

  private readonly host = viewChild('host', { read: ViewContainerRef });

  protected readonly tone = computed(() => TONES[this.modal()?.type ?? 'info']);

  constructor() {
    effect(() => {
      const state = this.modal();
      const host = this.host();

      if (!host) {
        return;
      }

      host.clear();

      if (state?.component) {
        const ref = host.createComponent(state.component);

        if (state.data !== undefined) {
          ref.setInput('data', state.data);
        }
      }
    });
  }

  protected trigger(action: ModalAction): void {
    const state = this.modal();

    if (!state) {
      return;
    }

    this.action.emit({ id: state.id, action });
    this.service.trigger(action, state.id);
    this.closed.emit(state.id);
  }

  protected onEscape(): void {
    if (this.modal()) {
      this.trigger('close');
    }
  }
}
