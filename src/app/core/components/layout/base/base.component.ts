import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ModalService } from '../../../services/modal.service';
import { CreateTransactionForm } from '../../../../features/transactions/components/create-transaction-form/create-transaction-form.component';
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
  sidebarCollapsed = signal(false);

  toggleMenu(): void {
    this.sidebarOpen.update((open) => !open);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  closeMenu(): void {
    this.sidebarOpen.set(false);
  }

  openAdd(): void {
    this.modal.open({
      title: 'Nueva transacción',
      subtitle: 'Importe, tipo y fecha',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: CreateTransactionForm,
    });
  }
}
