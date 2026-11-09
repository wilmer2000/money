import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { LoginService } from '../../services/login.service';

const FIELDS = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6'] as const;

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-surface-muted p-4">
      <form class="card w-full max-w-sm p-6" [formGroup]="form" (ngSubmit)="submit()">
        <h1 class="text-lg font-semibold text-text-primary">Ingresá tu PIN</h1>
        <p class="label-helper">
          La primera vez que lo ingreses quedará guardado en este dispositivo.
        </p>

        <div class="my-6 flex justify-between gap-2">
          @for (field of fields; track field; let i = $index) {
            <input
              #pinInput
              [formControlName]="field"
              type="password"
              inputmode="numeric"
              maxlength="1"
              autocomplete="off"
              class="input w-11 text-center text-lg"
              [attr.aria-label]="'Dígito ' + (i + 1)"
              (input)="onInput(i, $event)"
              (keydown.backspace)="onBackspace(i, $event)"
            />
          }
        </div>

        @if (error()) {
          <p class="mb-3 text-sm text-danger" role="alert">{{ error() }}</p>
        }

        <button type="submit" class="btn-primary w-full" [disabled]="form.invalid">Ingresar</button>
      </form>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly formBuilder = inject(FormBuilder);
  private readonly loginService = inject(LoginService);
  private readonly router = inject(Router);
  private readonly inputs = viewChildren<ElementRef<HTMLInputElement>>('pinInput');

  readonly fields = FIELDS;
  readonly error = signal('');

  readonly form = this.formBuilder.nonNullable.group({
    d1: ['', Validators.pattern(/^\d$/)],
    d2: ['', Validators.pattern(/^\d$/)],
    d3: ['', Validators.pattern(/^\d$/)],
    d4: ['', Validators.pattern(/^\d$/)],
    d5: ['', Validators.pattern(/^\d$/)],
    d6: ['', Validators.pattern(/^\d$/)],
  });

  constructor() {
    afterNextRender(() => this.inputs()[0]?.nativeElement.focus());
  }

  onInput(index: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const digit = input.value.replace(/\D/g, '').slice(-1);

    input.value = digit;
    this.form.controls[FIELDS[index]].setValue(digit);
    this.error.set('');

    if (digit) {
      this.inputs()[index + 1]?.nativeElement.focus();
    }
  }

  onBackspace(index: number, event: Event): void {
    if (index > 0 && !this.form.controls[FIELDS[index]].value) {
      event.preventDefault();
      this.inputs()[index - 1]?.nativeElement.focus();
    }
  }

  submit(): void {
    if (!this.form.valid) {
      return;
    }

    const digits = FIELDS.map((field) => this.form.controls[field].value);

    if (this.loginService.login(digits)) {
      void this.router.navigate(['/']);
      return;
    }

    // Wrong PIN: keep the lock and try again.
    this.form.reset();
    this.inputs()[0]?.nativeElement.focus();
    this.error.set('PIN incorrecto.');
  }
}
