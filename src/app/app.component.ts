import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './core/components/header/header.component';
import { Menu } from './core/components/menu/menu.component';
import { Modal } from './core/components/modal/modal.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Menu, Modal],
  templateUrl: './app.component.html',
  styles: [':host { display: block; width: 100%; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
