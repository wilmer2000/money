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
import { ReviewHeader } from '../../../../shared/components/review-header/review-header.component';
import { CategoriesService } from '../../../categories/services/categories.service';
import { CreditCardService } from '../../../credit-card/services/credit-card.service';
import { CreditCard } from '../../../credit-card/interfaces/credit-card.interface';
import { PaymentService } from '../../../payments/services/payments.service';
import { Payment } from '../../../payments/interfaces/payment.interface';
import { TransactionsService } from '../../../transactions/services/transactions.service';
import { Transaction } from '../../../transactions/interfaces/transaction.interface';
import { CreditCardWizard } from '../../../uploader/components/credit-card-wizard/credit-card-wizard.component';
import { PaymentsWizard } from '../../../uploader/components/payments-wizard/payments-wizard.component';
import { TransactionsWizard } from '../../../uploader/components/transactions-wizard/transactions-wizard.component';
import { RULE_FILTERS } from '../../filters/rules.filter';
import { Rule, RuleRow, RULE_TYPE_LABELS, RuleType } from '../../interfaces/rule.interface';
import { RulesService } from '../../services/rules.service';
import { matchRuleCategory } from '../../utils/rule-category.util';
import { RuleForm } from '../rule-form/rule-form.component';
import { RunRuleForm } from '../run-rule-form/run-rule-form.component';

@Component({
  selector: 'app-rules',
  imports: [
    FormsModule,
    Container,
    Filters,
    TablePager,
    Toggle,
    ReviewHeader,
    TransactionsWizard,
    CreditCardWizard,
    PaymentsWizard,
  ],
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
  private readonly transactionsService = inject(TransactionsService);
  private readonly creditCardService = inject(CreditCardService);
  private readonly paymentService = inject(PaymentService);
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

  reviewType = signal<RuleType | null>(null);
  reviewTransactions = signal<Transaction[]>([]);
  reviewCreditCards = signal<CreditCard[]>([]);
  reviewPayments = signal<Payment[]>([]);
  private readonly originals = new Map<string, Transaction | CreditCard | Payment>();

  reviewed = computed(
    () =>
      this.reviewTransactions().length +
      this.reviewCreditCards().length +
      this.reviewPayments().length,
  );
  modified = computed(
    () =>
      this.currentRows().filter((row) => row.category !== this.originals.get(row.id)?.category)
        .length,
  );
  total = computed(() => {
    switch (this.reviewType()) {
      case 'transactions':
        return this.transactionsService.transactions().length;
      case 'credit-card':
        return this.creditCardService.creditCards().length;
      case 'payments':
        return this.paymentService.payments().length;
      default:
        return 0;
    }
  });
  cards = computed(() => [
    { label: 'Revisados', value: this.reviewed() },
    { label: 'Modificados', value: this.modified() },
    { label: 'Total', value: this.total() },
  ]);

  private currentRows = computed<(Transaction | CreditCard | Payment)[]>(() => {
    switch (this.reviewType()) {
      case 'transactions':
        return this.reviewTransactions();
      case 'credit-card':
        return this.reviewCreditCards();
      case 'payments':
        return this.reviewPayments();
      default:
        return [];
    }
  });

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

  runRule(rule: Rule): void {
    const detail = `«${rule.content}». Categoría: ${this.categories.name(rule.categoryToUse)}.`;

    if (rule.type === 'all') {
      this.modal.open({
        title: 'Ejecutar regla',
        subtitle: `${detail} Elegí sobre qué tabla aplicarla.`,
        type: 'info',
        buttons: { okButton: true, closeButton: true },
        okLabel: 'Ejecutar',
        component: RunRuleForm,
        data: { apply: (type: RuleType) => this.applyRule(rule, type) },
      });

      return;
    }

    const modalId = this.modal.open({
      title: 'Ejecutar regla',
      subtitle: `${detail} Se aplicará a ${RULE_TYPE_LABELS.get(rule.type) ?? rule.type}.`,
      type: 'info',
      buttons: { okButton: true, closeButton: true },
      okLabel: 'Ejecutar',
    });

    this.modal.action$
      .pipe(
        filter((event) => event.id === modalId && event.action === 'ok'),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.applyRule(rule, rule.type));
  }

  cancelReview(): void {
    this.reviewType.set(null);
    this.reviewTransactions.set([]);
    this.reviewCreditCards.set([]);
    this.reviewPayments.set([]);
    this.originals.clear();
  }

  saveReview(): void {
    const type = this.reviewType();

    if (!type) {
      return;
    }

    if (type === 'transactions') {
      this.persist(this.reviewTransactions(), (ids, patch) =>
        this.transactionsService.editSelected(ids, patch),
      );
    } else if (type === 'credit-card') {
      this.persist(this.reviewCreditCards(), (ids, patch) =>
        this.creditCardService.editSelected(ids, patch),
      );
    } else {
      this.persist(this.reviewPayments(), (ids, patch) =>
        this.paymentService.editSelected(ids, patch),
      );
    }

    this.cancelReview();
  }

  private applyRule(rule: Rule, type: RuleType): void {
    const matches = (fields: string[]) => matchRuleCategory(fields, [rule]) !== '';

    this.cancelReview();

    if (type === 'transactions') {
      const rows = this.transactionsService
        .transactions()
        .filter((row) => matches([row.reference, row.concept, row.description]));

      rows.forEach((row) => this.originals.set(row.id, row));
      this.reviewTransactions.set(rows.map((row) => ({ ...row, category: rule.categoryToUse })));
    } else if (type === 'credit-card') {
      const rows = this.creditCardService.creditCards().filter((row) => matches([row.description]));

      rows.forEach((row) => this.originals.set(row.id, row));
      this.reviewCreditCards.set(rows.map((row) => ({ ...row, category: rule.categoryToUse })));
    } else if (type === 'payments') {
      const rows = this.paymentService
        .payments()
        .filter((row) =>
          matches([
            row.transactionType,
            row.referenceNumber,
            row.concept,
            row.origin,
            row.destination,
          ]),
        );

      rows.forEach((row) => this.originals.set(row.id, row));
      this.reviewPayments.set(rows.map((row) => ({ ...row, category: rule.categoryToUse })));
    }

    this.reviewType.set(type);
  }

  // Writes only the fields changed while reviewing, one update per identical patch.
  private persist<T extends { id: string }>(
    rows: T[],
    update: (ids: string[], patch: Partial<T>) => void,
  ): void {
    const groups = new Map<string, { ids: string[]; patch: Partial<T> }>();

    for (const row of rows) {
      const before = this.originals.get(row.id);
      const patch: Record<string, unknown> = {};

      for (const [key, value] of Object.entries(row)) {
        if (key !== 'id' && !Object.is(value, before?.[key as keyof typeof before])) {
          patch[key] = value;
        }
      }

      if (Object.keys(patch).length === 0) {
        continue;
      }

      const signature = JSON.stringify(patch);
      const group = groups.get(signature) ?? { ids: [], patch: patch as Partial<T> };

      group.ids.push(row.id);
      groups.set(signature, group);
    }

    for (const { ids, patch } of groups.values()) {
      update(ids, patch);
    }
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
