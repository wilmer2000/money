/** Raw values collected by the manual transaction form (all text inputs). */
export interface TransactionFormData {
  date: string;
  reference: string;
  concept: string;
  description: string;
  amount: string;
  direction: 'debit' | 'credit';
  category: string;
  type: string;
}
