import { computed, Injectable, signal, Type } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export type ModalType = 'error' | 'warning' | 'success' | 'info';

export type ModalAction = 'ok' | 'close' | 'back';

export interface ModalButtons {
  okButton?: boolean;
  closeButton?: boolean;
  backButton?: boolean;
}

export interface ModalConfig {
  title?: string;
  subtitle?: string;
  type?: ModalType;
  buttons?: ModalButtons;
  /** Data passed as the `data` input of the dynamic component. */
  data?: unknown;
  /** Component rendered inside the modal body. */
  component?: Type<unknown>;
}

export interface ModalState extends ModalConfig {
  id: number;
  title: string;
  subtitle: string;
  type: ModalType;
  buttons: Required<ModalButtons>;
}

export interface ModalEvent {
  id: number;
  action: ModalAction;
}

const DEFAULT_BUTTONS: Required<ModalButtons> = {
  okButton: true,
  closeButton: true,
  backButton: false,
};

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  private readonly stack = signal<ModalState[]>([]);
  private readonly actionSubject = new Subject<ModalEvent>();
  private readonly closedSubject = new Subject<number>();
  private sequence = 0;

  modal = computed<ModalState | null>(() => this.stack().at(-1) ?? null);
  action$: Observable<ModalEvent> = this.actionSubject.asObservable();
  closed$: Observable<number> = this.closedSubject.asObservable();

  open(config: ModalConfig = {}): number {
    const id = ++this.sequence;

    this.stack.update((current) => [
      ...current,
      {
        id,
        title: config.title ?? 'Aviso',
        subtitle: config.subtitle ?? '',
        type: config.type ?? 'info',
        buttons: { ...DEFAULT_BUTTONS, ...config.buttons },
        data: config.data,
        component: config.component,
      },
    ]);

    return id;
  }

  trigger(action: ModalAction, id: number = this.modal()?.id ?? 0): void {
    if (!this.stack().some((modal) => modal.id === id)) {
      return;
    }

    this.actionSubject.next({ id, action });
    this.close(id);
  }

  close(id: number = this.modal()?.id ?? 0): void {
    if (!this.stack().some((modal) => modal.id === id)) {
      return;
    }

    this.stack.update((current) => current.filter((modal) => modal.id !== id));
    this.closedSubject.next(id);
  }

  closeAll(): void {
    for (const modal of [...this.stack()].reverse()) {
      this.close(modal.id);
    }
  }
}
