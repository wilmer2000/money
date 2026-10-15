import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-base',
  imports: [RouterOutlet],
  template: `
    <main class="min-h-screen bg-gray-100 flex justify-center p-6">
      <div class="w-full max-w-7xl space-y-4">
        <router-outlet />
      </div>
    </main>
  `,
  styles: ``,
})
export class Base {}
