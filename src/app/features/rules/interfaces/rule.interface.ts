import { Option } from '../../../shared/constants/option.interface';

export type RuleType = 'all' | 'transactions' | 'credit-card' | 'payments';

export interface Rule {
  id: string;
  content: string;
  createDate: string;
  categoryToUse: string;
  type: RuleType;
  active: boolean;
}

// Form payload: id and createDate are assigned by the service.
export interface RuleFormData {
  content: string;
  categoryToUse: string;
  type: RuleType;
  active: boolean;
}

export interface RuleRow extends Rule {
  categoryName: string;
  typeLabel: string;
}

export const RULE_TYPE_OPTIONS: Option[] = [
  { id: 'all', label: 'Todos' },
  { id: 'transactions', label: 'Transacciones' },
  { id: 'credit-card', label: 'Tarjeta de crédito' },
  { id: 'payments', label: 'Pagos' },
];

export const RULE_TYPE_LABELS = new Map(RULE_TYPE_OPTIONS.map(({ id, label }) => [id, label]));
