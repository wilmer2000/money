import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Header } from './core/components/layout/header/header.component';
import { Menu } from './core/components/layout/menu/menu.component';
import { Modal } from './core/components/modal/modal.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Menu, Modal, NgClass],
  templateUrl: './app.component.html',
  styles: [':host { display: block; width: 100%; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly sidebarOpen = signal(false);

  toggleMenu(): void {
    this.sidebarOpen.update((open) => !open);
  }

  closeMenu(): void {
    this.sidebarOpen.set(false);
  }
}
