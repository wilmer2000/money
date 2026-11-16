import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { parseAmount } from '../../../core/utils/amount.util';
import { parseDate } from '../../../core/utils/date.util';
import { TYPE_OPTIONS } from '../../../shared/constants/type.constants';
import { Type } from '../../../shared/enums/type.enum';
import { CategoriesService } from '../../categories/services/categories.service';
import { RulesService } from '../../rules/services/rules.service';
import { matchRuleCategory } from '../../rules/utils/rule-category.util';
import { CreditCard } from '../interfaces/credit-card.interface';
import { CreditCardFormData } from '../interfaces/credit-card-form-data.interface';
import { CreditCardRepository } from '../repository/credit-card.repository';
import {
  findCreditCardDuplicateGroups,
  freshCreditCardRows,
} from '../utils/credit-card-duplicates.util';

@Injectable({
  providedIn: 'root',
})
export class CreditCardService {
  private readonly repository = inject(CreditCardRepository);
  private readonly csvService = inject(CsvService);
  private readonly categories = inject(CategoriesService);
  private readonly rules = inject(RulesService);
  private _creditCards = signal<CreditCard[]>([]);

  creditCards = this._creditCards.asReadonly();
  duplicates = computed(() => findCreditCardDuplicateGroups(this._creditCards()));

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

  editSelected(ids: string[], patch: Partial<CreditCard>): void {
    this.repository.updateFields(ids, patch);
    this._creditCards.set(this.repository.findAll());
  }

  updateCreditCard(id: string, data: CreditCardFormData): void {
    this.editSelected([id], {
      date: parseDate(data.date) ?? new Date(),
      cardNumber: data.cardNumber.trim(),
      authorizationNumber: data.authorizationNumber.trim(),
      description: data.description.trim(),
      originalAmount: parseAmount(data.originalAmount),
      amountUyu: parseAmount(data.amountUyu),
      amountUsd: parseAmount(data.amountUsd),
      category: data.category,
      type: data.type,
    });
  }

  // Parses the file without writing it; save() persists whatever preview returns.
  preview(file: File): Observable<{ rows: CreditCard[]; duplicates: CreditCard[] }> {
    const existing = this._creditCards();

    return this.csvService
      .parseCsvFile(
        file,
        (row): CreditCard => {
          const originalAmount = parseAmount(row.original_amount);
          const amountUyu = parseAmount(row.amount_uyu);
          const amountUsd = parseAmount(row.amount_usd);
          const type = Type.CardPayment;

          return {
            id: String(row.id ?? '').trim() || crypto.randomUUID(),
            originalAmount,
            amountUyu,
            amountUsd,
            type,
            date: parseDate(row.date) ?? new Date(0),
            cardNumber: String(row.card_number ?? ''),
            authorizationNumber: String(row.authorization_number ?? ''),
            description: String(row.description ?? ''),
            category: String(row.category ?? '').trim(),
          };
        },
        ['date', 'original_amount', 'amount_uyu', 'amount_usd'],
      )
      .pipe(
        map((rows) => {
          const rules = this.rules.forType('credit-card');
          const all = rows.map((row) => ({
            ...row,
            category:
              this.categories.resolve(row.category) || matchRuleCategory([row.description], rules),
            type: this.resolveType(row.type),
          }));
          const fresh = freshCreditCardRows(all, existing);
          const freshRows = new Set(fresh);
          const duplicates = all.filter((row) => !freshRows.has(row));

          return { rows: all, duplicates };
        }),
      );
  }

  async save(rows: CreditCard[]): Promise<void> {
    await this.repository.save(rows);
    this._creditCards.set(this.repository.findAll());
  }

  // CSV files may carry the id or the label of a type; unknown values are kept
  // as-is so no import information is lost.
  private resolveType(value: Type | string): Type {
    const raw = String(value ?? '').trim();
    const term = raw.toLowerCase();
    const match = TYPE_OPTIONS.find(
      (option) => option.id.toLowerCase() === term || option.label.toLowerCase() === term,
    );

    return (match?.id ?? raw) as Type;
  }
}
