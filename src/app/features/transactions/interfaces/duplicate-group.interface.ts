import { Transaction } from './transaction.interface';

export interface DuplicateGroup {
  key: string;
  rows: Transaction[];
}
