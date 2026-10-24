import { Type } from '../enums/type.enum';
import { Option } from './option.interface';

export const TYPE_OPTIONS: Option[] = [
  { id: Type.Income, label: 'Ingreso' },
  { id: Type.Expense, label: 'Gasto' },
  { id: Type.InternalTransfer, label: 'Transferencia interna' },
  { id: Type.CardPayment, label: 'Pago de tarjeta' },
  { id: Type.Adjustment, label: 'Ajuste' },
  { id: Type.Ignore, label: 'Ignorar' },
];
