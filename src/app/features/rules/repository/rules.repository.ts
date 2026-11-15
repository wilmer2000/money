import { Injectable } from '@angular/core';
import { RepositoryBase } from '../../../core/repository/repository.base';
import { Rule } from '../interfaces/rule.interface';

@Injectable({
  providedIn: 'root',
})
export class RulesRepository extends RepositoryBase<Rule> {
  protected override table = 'rules';
  protected override defaultOrder = 'create_date DESC';

  protected toRow(entity: Rule): Record<string, unknown> {
    return {
      id: entity.id,
      content: entity.content,
      create_date: entity.createDate,
      category_to_use: entity.categoryToUse,
      type: entity.type,
      active: entity.active ? 1 : 0,
    };
  }

  protected fromRow(row: Record<string, any>): Rule {
    return {
      id: row['id'],
      content: row['content'] ?? '',
      createDate: row['create_date'] ?? '',
      categoryToUse: row['category_to_use'] ?? '',
      type: row['type'] ?? 'transactions',
      active: Number(row['active']) === 1,
    };
  }

  // Batch edits speak entity property names; SQLite stores the boolean as 0/1.
  override updateFields(ids: string[], patch: Partial<Rule>): Rule[] {
    const columns: Record<string, string> = {
      createDate: 'create_date',
      categoryToUse: 'category_to_use',
    };
    const row = Object.fromEntries(
      Object.entries(patch).map(([key, value]) => [
        columns[key] ?? key,
        key === 'active' ? (value ? 1 : 0) : value,
      ]),
    );

    return super.updateFields(ids, row as Partial<Rule>);
  }
}
