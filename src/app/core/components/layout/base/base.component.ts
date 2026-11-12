import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ModalService } from '../../../services/modal.service';
import { TransactionForm } from '../../../../features/transactions/components/transaction-form/transaction-form.component';
import { Header } from '../header/header.component';
import { Menu } from '../menu/menu.component';

@Component({
  selector: 'app-base',
  imports: [RouterOutlet, Header, Menu],
  templateUrl: './base.component.html',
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

  sidebarOpen = signal(false);

  toggleMenu(): void {
    this.sidebarOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.sidebarOpen.set(false);
  }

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
