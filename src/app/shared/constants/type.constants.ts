import { Type } from '../enums/type.enum';
import { Option } from './option.interface';

export const TYPE_OPTIONS: Option[] = [
  { id: Type.Income, label: 'Ingreso', icon: '📥' },
  { id: Type.Expense, label: 'Gasto', icon: '💸' },
  { id: Type.InternalTransfer, label: 'Transferencia interna', icon: '🔄' },
  { id: Type.CardPayment, label: 'Pago de tarjeta', icon: '💳' },
  { id: Type.Adjustment, label: 'Ajuste', icon: '⚖️' },
  { id: Type.Ignore, label: 'Ignorar', icon: '🚫' },
];
