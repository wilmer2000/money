import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CsvService } from '../../../core/services/csv.service';
import { TYPE_OPTIONS } from '../../../shared/constants/type.constants';
import { Type } from '../../../shared/enums/type.enum';
import { CategoriesService } from '../../categories/services/categories.service';
import { CreditCard } from '../interfaces/credit-card.interface';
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

  // Parses and filters the file without writing it; save() persists the preview.
  preview(file: File): Observable<CreditCard[]> {
    const existing = this._creditCards();

    return this.csvService.parseCreditCardCsvFile(file).pipe(
      map((rows) =>
        rows.map((row) => ({
          ...row,
          category: this.categories.resolve(row.category),
          type: this.resolveType(row.type),
        })),
      ),
      map((rows) => freshCreditCardRows(rows, existing)),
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
