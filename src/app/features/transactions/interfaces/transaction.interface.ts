import { Type } from '../../../shared/enums/type.enum';
import { Category } from '../../../shared/enums/category.enum';

export interface Transaction {
  id: string;
  date: Date;
  reference: string;
  concept: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  category: Category;
  type: Type;
}
