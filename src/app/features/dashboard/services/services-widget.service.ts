import { inject, Injectable, signal } from '@angular/core';
import { StorageService } from '../../../core/services/storage.service';

const STORAGE_KEY = 'services-widget-categories';

const DEFAULT_CATEGORY_IDS = ['HOUSING', 'INTERNET', 'UTILITIES', 'HEALTH'];

@Injectable({
  providedIn: 'root',
})
export class ServicesWidgetService {
  private readonly storage = inject(StorageService);
  private readonly _categoryIds = signal<string[]>(
    this.storage.getItem<string[]>(STORAGE_KEY) ?? DEFAULT_CATEGORY_IDS,
  );

  categoryIds = this._categoryIds.asReadonly();

  save(categoryIds: string[]): void {
    this._categoryIds.set(categoryIds);
    this.storage.setItem(STORAGE_KEY, categoryIds);
  }
}
