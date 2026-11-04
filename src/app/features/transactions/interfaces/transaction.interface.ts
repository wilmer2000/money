import { Type } from '../../../shared/enums/type.enum';

export interface Transaction {
  id: string;
  date: Date;
  reference: string;
  concept: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  category: string;
  type: Type;
}
