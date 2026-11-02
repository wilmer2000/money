import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Observable, filter, map, take } from 'rxjs';
import { Container } from '../../../../shared/components/container/container.component';
import { ModalService } from '../../../../core/services/modal.service';
import { TransactionsService } from '../../../transactions/services/transactions.service';
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { TransactionsWizard } from '../transactions-wizard/transactions-wizard.component';
import { CreditCardWizard } from '../credit-card-wizard/credit-card-wizard.component';

type UploadStep = 'select' | 'transactions' | 'credit-card';

@Component({
  selector: 'app-uploader',
  templateUrl: './uploader.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  imports: [Container, TransactionsWizard, CreditCardWizard],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Uploader {
  private readonly transactionsService = inject(TransactionsService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly modal = inject(ModalService);

  step = signal<UploadStep>('select');

  duplicates = computed(() => {
    switch (this.step()) {
      case 'transactions':
        return this.transactionsService.duplicates().length;
      case 'credit-card':
        return this.creditCardService.duplicates().length;
      default:
        return 0;
    }
  });

  upload(event: Event, step: Exclude<UploadStep, 'select'>): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    input.value = '';

    if (step === 'transactions') {
      this.transactionsService.upload(file).subscribe(() => this.step.set(step));
      return;
    }

    this.creditCardService.upload(file).subscribe(() => this.step.set(step));
  }

  // Leaving the step 2 result with duplicates pending asks for confirmation.
  canDeactivate(): boolean | Observable<boolean> {
    if (this.duplicates() === 0) {
      return true;
    }

    const modalId = this.modal.open({
      title: 'Salir con duplicados sin revisar',
      subtitle: `Hay ${this.duplicates()} filas duplicadas pendientes de revisar.`,
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
    });

    return this.modal.action$.pipe(
      filter((event) => event.id === modalId),
      take(1),
      map((event) => event.action === 'ok'),
    );
  }
}
