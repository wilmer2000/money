import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-base',
  imports: [RouterOutlet],
  template: ` <div class="flex w-full max-w-7xl mx-auto"><router-outlet /></div> `,
  styles: `:host { display: block; width: 100%; }`,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Base {}
