import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ModalService } from '../../../services/modal.service';
import { TransactionForm } from '../../../../features/transactions/components/transaction-form/transaction-form.component';
import { PwaUpdate } from '../../pwa-update/pwa-update.component';

@Component({
  selector: 'app-base',
  imports: [RouterOutlet, PwaUpdate],
  template: `
    <app-pwa-update />

    <div class="flex w-full max-w-7xl mx-auto">
      <router-outlet />
    </div>

    <button
      type="button"
      aria-label="Nueva transacción"
      class="fixed bottom-6 right-6 z-50 flex w-14 h-14 justify-center items-center rounded-full bg-accent-600 hover:bg-accent-700 text-white text-2xl shadow-lg cursor-pointer"
      (click)="openAdd()"
    >
      +
    </button>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Base {
  private readonly modal = inject(ModalService);

  openAdd(): void {
    this.modal.open({
      title: 'Nueva transacción',
      subtitle: 'Completa todos los campos',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: TransactionForm,
    });
  }
}
