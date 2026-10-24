import { DuplicateMatch } from './duplicate-match.interface';
import { Transaction } from './transaction.interface';

export interface UploadSplit {
  fresh: Transaction[];
  duplicates: DuplicateMatch[];
}
