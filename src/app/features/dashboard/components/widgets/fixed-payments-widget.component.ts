import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ModalService } from '../../../../core/services/modal.service';
import { FixedPayment } from '../../interfaces/fixed-payment.interface';
import { FixedPaymentsService } from '../../services/fixed-payments.service';
import { FixedPaymentForm } from '../fixed-payment-form/fixed-payment-form.component';

@Component({
  selector: 'app-fixed-payments-widget',
  template: `
    <div class="card flex flex-col gap-2 p-3 md:p-6 w-full">
      <div class="flex items-center justify-between">
        <span class="text-sm font-medium text-text-muted uppercase tracking-wider">{{
          title
        }}</span>
        <button
          type="button"
          aria-label="Agregar pago fijo"
          class="cursor-pointer rounded px-2 text-lg text-accent-600 hover:bg-surface-muted"
          (click)="openForm()"
        >
          +
        </button>
      </div>
      <ul class="flex flex-col gap-y-2">
        @for (payment of fixedPayments.payments(); track payment.id) {
          <li class="flex items-center gap-2 rounded-lg border border-gray-200 p-2">
            <label class="flex flex-1 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                [checked]="payment.state"
                (change)="fixedPayments.toggle(payment.id)"
              />
              <span aria-hidden="true" class="text-lg">{{ payment.icon }}</span>
              <span
                class="text-sm"
                [class.line-through]="payment.state"
                [class.text-text-muted]="payment.state"
              >
                {{ payment.name }}
              </span>
            </label>
            <button
              type="button"
              aria-label="Editar"
              class="cursor-pointer rounded p-1 text-sm hover:bg-surface-muted"
              (click)="openForm(payment)"
            >
              ✏️
            </button>
            <button
              type="button"
              aria-label="Eliminar"
              class="cursor-pointer rounded p-1 text-sm hover:bg-surface-muted"
              (click)="fixedPayments.remove(payment.id)"
            >
              🗑️
            </button>
          </li>
        } @empty {
          <p class="text-sm text-text-muted">Sin pagos fijos.</p>
        }
      </ul>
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
export class FixedPaymentsWidget {
  protected readonly fixedPayments = inject(FixedPaymentsService);
  private readonly modal = inject(ModalService);

  readonly title = 'Pagos fijos mensuales';

  openForm(payment?: FixedPayment): void {
    this.modal.open({
      title: payment ? 'Editar pago fijo' : 'Nuevo pago fijo',
      subtitle: payment ? 'Modificá los datos del pago.' : 'Completá los datos del pago.',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      okLabel: payment ? 'Guardar' : 'Crear',
      component: FixedPaymentForm,
      data: payment ?? null,
    });
  }
}
