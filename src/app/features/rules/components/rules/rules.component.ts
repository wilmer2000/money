import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Filters } from '../../../../core/components/filters/filters.component';
import type { Selections } from '../../../../core/components/filters/filters.component';
import { Toggle } from '../../../../core/components/form/toggle/toggle.component';
import { TablePager } from '../../../../core/components/table-pager/table-pager.component';
import { TableColumn } from '../../../../core/components/table/table.component';
import { ModalService } from '../../../../core/services/modal.service';
import { dateOnly, dateTime } from '../../../../core/utils/date.util';
import { Container } from '../../../../shared/components/container/container.component';
import { CategoriesService } from '../../../categories/services/categories.service';
import { RULE_FILTERS } from '../../filters/rules.filter';
import { Rule, RuleRow, RULE_TYPE_LABELS } from '../../interfaces/rule.interface';
import { RulesService } from '../../services/rules.service';
import { RuleForm } from '../rule-form/rule-form.component';

@Component({
  selector: 'app-rules',
  imports: [FormsModule, Container, Filters, TablePager, Toggle],
  templateUrl: './rules.component.html',
  styles: `
    :host {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rules {
  private readonly rulesService = inject(RulesService);
  private readonly categories = inject(CategoriesService);
  private readonly modal = inject(ModalService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly initialRange = (() => {
    const year = new Date().getFullYear();

    return { from: `${year}-01-01`, to: `${year}-12-31` };
  })();

  filters = RULE_FILTERS;
  rules = this.rulesService.rules;
  range = signal(this.initialRange);
  content = signal('');
  type = signal('all');
  active = signal('all');
  sortKey = signal('createDate');
  sortDirection = signal<'asc' | 'desc'>('desc');

  rows = computed<RuleRow[]>(() =>
    this.filtered().map((rule) => ({
      ...rule,
      categoryName: this.categories.name(rule.categoryToUse),
      typeLabel: RULE_TYPE_LABELS.get(rule.type) ?? rule.type,
    })),
  );

  columns = computed<TableColumn[]>(() => [
    { key: 'createDate', label: 'Fecha', format: 'date', class: 'whitespace-nowrap' },
    { key: 'content', label: 'Contenido', class: 'w-full' },
    { key: 'categoryName', label: 'Categoría', class: 'whitespace-nowrap w-full' },
    { key: 'typeLabel', label: 'Tipo', class: 'whitespace-nowrap' },
    { key: 'active', label: 'Activa', class: 'whitespace-nowrap text-center' },
  ]);

  setSelection(selections: Selections): void {
    const [from = '', to = ''] = selections['createDate'] ?? [];

    this.range.set({ from, to });
    this.content.set(selections['content']?.[0] ?? '');
    this.type.set(selections['type']?.[0] ?? 'all');
    this.active.set(selections['active']?.[0] ?? 'all');
  }

  setSort(event: { key: string; direction: 'asc' | 'desc' }): void {
    this.sortKey.set(event.key);
    this.sortDirection.set(event.direction);
  }

  setActive(id: string, active: boolean): void {
    this.rulesService.setActive(id, active);
  }

  openCreate(): void {
    this.modal.open({
      title: 'Nueva regla',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      okLabel: 'Crear',
      component: RuleForm,
    });
  }

  openEdit(rule: Rule): void {
    this.modal.open({
      title: 'Editar regla',
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      component: RuleForm,
      data: rule,
    });
  }

  confirmRemove(rule: Rule): void {
    const modalId = this.modal.open({
      title: 'Eliminar regla',
      subtitle: 'La regla se eliminará de forma permanente.',
      type: 'warning',
      buttons: { okButton: true, closeButton: true },
      okLabel: 'Eliminar',
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.rulesService.remove(rule.id));
  }

  private filtered(): Rule[] {
    const term = this.content().trim().toLowerCase();
    const range = this.range();
    const type = this.type();
    const active = this.active();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const key = this.sortKey();

    return this.rules()
      .filter((rule) => {
        const day = dateOnly(rule.createDate);

        return (
          (range.from === '' || day >= range.from) &&
          (range.to === '' || day <= range.to) &&
          (term === '' || rule.content.toLowerCase().includes(term)) &&
          (type === 'all' || rule.type === type) &&
          (active === 'all' || String(rule.active) === active)
        );
      })
      .sort((a, b) => direction * this.compare(a, b, key));
  }

  private compare(a: Rule, b: Rule, key: string): number {
    const left = this.sortValue(a, key);
    const right = this.sortValue(b, key);

    if (typeof left === 'number' && typeof right === 'number') {
      return left - right;
    }

    return String(left).localeCompare(String(right), 'es', { numeric: true });
  }

  private sortValue(rule: Rule, key: string): string | number {
    if (key === 'createDate') {
      return dateTime(rule.createDate);
    }

    if (key === 'typeLabel') {
      return RULE_TYPE_LABELS.get(rule.type) ?? rule.type;
    }

    if (key === 'active') {
      return rule.active ? 1 : 0;
    }

    return String(rule[key as keyof Rule] ?? '');
  }
}
