import { DuplicateOrigin } from '../types/duplicate-origin.type';
import { Transaction } from './transaction.interface';

export interface DuplicateMatch {
  transaction: Transaction;
  origin: DuplicateOrigin;
}
