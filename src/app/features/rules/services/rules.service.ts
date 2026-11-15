import { inject, Injectable, signal } from '@angular/core';
import { dateOnly } from '../../../core/utils/date.util';
import { Rule, RuleFormData } from '../interfaces/rule.interface';
import { RulesRepository } from '../repository/rules.repository';

@Injectable({
  providedIn: 'root',
})
export class RulesService {
  private readonly repository = inject(RulesRepository);
  private readonly _rules = signal<Rule[]>([]);

  rules = this._rules.asReadonly();

  initLoadData(): void {
    this._rules.set(this.repository.findAll());
  }

  create(data: RuleFormData): void {
    this.repository.create({ id: crypto.randomUUID(), createDate: dateOnly(new Date()), ...data });
    this.initLoadData();
  }

  update(rule: Rule): void {
    this.repository.update(rule);
    this.initLoadData();
  }

  remove(id: string): void {
    this.repository.remove(id);
    this.initLoadData();
  }

  setActive(id: string, active: boolean): void {
    this.repository.updateFields([id], { active });
    this.initLoadData();
  }
}
