import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { filter } from 'rxjs';
import { ModalService } from '../../../../core/services/modal.service';
import { IconSelector } from '../../../../core/components/form/icon-selector/icon-selector.component';
import { Input } from '../../../../core/components/form/input/input.component';
import { FixedPayment } from '../../interfaces/fixed-payment.interface';
import { FixedPaymentsService } from '../../services/fixed-payments.service';

@Component({
  selector: 'app-fixed-payment-form',
  imports: [ReactiveFormsModule, IconSelector, Input],
  template: `
    <form class="grid grid-cols-1 gap-4" [formGroup]="form">
      <app-input
        id="fixed-payment-name"
        label="Nombre"
        placeholder="Alquiler"
        formControlName="name"
      />
      <app-icon-selector formControlName="icon" />
    </form>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FixedPaymentForm {
  private readonly formBuilder = inject(FormBuilder);
  private readonly modalService = inject(ModalService);
  private readonly fixedPayments = inject(FixedPaymentsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly modalId = this.modalService.modal()?.id;

  data = input<FixedPayment | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', Validators.required],
    icon: [''],
  });

  constructor() {
    effect(() => {
      const payment = this.data();

      if (payment) {
        this.form.patchValue(payment);
      }
    });

    this.modalService.action$
      .pipe(
        filter((event) => event.id === this.modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.save());
  }

  private save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.modalService.open({
        title: 'Pago fijo',
        subtitle: 'El nombre es obligatorio',
        type: 'warning',
        buttons: { okButton: true, closeButton: true },
        okLabel: 'Volver',
      });
      return;
    }

    const data = this.form.getRawValue();
    const payment = this.data();

    if (payment) {
      this.fixedPayments.update({ ...payment, ...data });
    } else {
      this.fixedPayments.create(data);
    }
  }
}
