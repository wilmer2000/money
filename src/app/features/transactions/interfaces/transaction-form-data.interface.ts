import { Type } from '../../../shared/enums/type.enum';

/** Raw values collected by the manual transaction form (all text inputs). */
export interface TransactionFormData {
  date: string;
  reference: string;
  concept: string;
  description: string;
  debit: string;
  credit: string;
  balance: string;
  category: string;
  type: Type;
}
