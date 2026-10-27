/** Raw values collected by the manual transaction form (all text inputs). */
export interface TransactionFormData {
  date: string;
  reference: string;
  concept: string;
  description: string;
  debit: string;
  credit: string;
  category: string;
  type: string;
}
