import { computed, inject, Injectable, signal } from '@angular/core';
import { SqlService } from '../../../core/services/sql.service';
import { Option } from '../../../shared/constants/option.interface';
import { Category, UNCATEGORIZED_ID } from '../interfaces/category.interface';
import { CategoriesRepository } from '../repository/categories.repository';

@Injectable({
  providedIn: 'root',
})
export class CategoriesService {
  private readonly repository = inject(CategoriesRepository);
  private readonly sqlite = inject(SqlService);
  private readonly _categories = signal<Category[]>([]);

  categories = this._categories.asReadonly();
  labels = computed(
    () => new Map(this._categories().map((category) => [category.id, category.name])),
  );
  // Single source for category menus: name plus icon.
  options = computed<Option[]>(() =>
    this._categories().map(({ id, name, icon }) => ({ id, label: name, icon })),
  );

  initLoadData(): void {
    this._categories.set(this.repository.findAll());
  }

  create(data: Omit<Category, 'id'>): void {
    this.repository.create({ id: crypto.randomUUID(), ...data });
    this.initLoadData();
  }

  update(category: Category): void {
    this.repository.update(category);
    this.initLoadData();
  }

  remove(id: string): void {
    if (id === UNCATEGORIZED_ID) {
      return;
    }

    this.sqlite.run('UPDATE transactions SET id_category = ? WHERE id_category = ?;', [
      UNCATEGORIZED_ID,
      id,
    ]);
    this.sqlite.run('UPDATE credit_card SET id_category = ? WHERE id_category = ?;', [
      UNCATEGORIZED_ID,
      id,
    ]);
    this.sqlite.run('UPDATE payments SET id_category = ? WHERE id_category = ?;', [
      UNCATEGORIZED_ID,
      id,
    ]);
    this.sqlite.run("UPDATE rules SET category_to_use = '' WHERE category_to_use = ?;", [id]);
    this.repository.remove(id);
    this.initLoadData();
  }

  name(id: string | null | undefined): string {
    if (!id) {
      return '';
    }

    return this.labels().get(id) ?? id;
  }

  // CSV files may carry the id or the label of a category; unknown values are
  // kept as-is so no import information is lost.
  resolve(value: unknown): string {
    const raw = String(value ?? '').trim();

    if (raw === '') {
      return '';
    }

    const term = raw.toLowerCase();
    const match = this._categories().find(
      (category) => category.id.toLowerCase() === term || category.name.toLowerCase() === term,
    );

    return match?.id ?? raw;
  }
}
