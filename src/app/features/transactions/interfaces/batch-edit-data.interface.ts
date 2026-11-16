import { Transaction } from './transaction.interface';

export interface BatchEditData {
  ids: string[];
  fields?: Partial<Transaction>;
  apply?: (ids: string[], patch: Partial<Transaction>) => void;
}
