import { Injectable } from '@angular/core';
import { RepositoryBase } from '../../../core/repository/repository.base';
import { Category } from '../interfaces/category.interface';

@Injectable({
  providedIn: 'root',
})
export class CategoriesRepository extends RepositoryBase<Category> {
  protected override table = 'categories';
  protected override defaultOrder = 'name COLLATE NOCASE ASC';

  protected toRow(entity: Category): Record<string, unknown> {
    return {
      id: entity.id,
      name: entity.name,
      description: entity.description ?? '',
      icon: entity.icon ?? '',
    };
  }

  protected fromRow(row: Record<string, any>): Category {
    return {
      id: row['id'],
      name: row['name'] ?? '',
      description: row['description'] ?? '',
      icon: row['icon'] ?? '',
    };
  }
}
