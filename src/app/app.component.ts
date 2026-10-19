import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './core/components/header/header.component';
import { Menu } from './core/components/menu/menu.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Menu],
  templateUrl: './app.component.html',
  styles: [],
})
export class App {}
