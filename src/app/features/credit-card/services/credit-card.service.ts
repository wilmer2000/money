import { inject, Injectable, signal } from '@angular/core';
import { CreditCard } from '../interfaces/credit-card.interface';
import { CreditCardRepository } from '../repository/credit-card.repository';

@Injectable({
  providedIn: 'root',
})
export class CreditCardService {
  private readonly repository = inject(CreditCardRepository);
  private _creditCards = signal<CreditCard[]>([]);

  creditCards = this._creditCards.asReadonly();

  initLoadData(): void {
    this._creditCards.set(this.repository.findAll());
  }

  removeSelected(ids: string[]): void {
    if (ids.length === 0) {
      return;
    }

    this.repository.removeAll(ids);
    this._creditCards.set(this.repository.findAll());
  }
}
