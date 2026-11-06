import { Type } from '../../../shared/enums/type.enum';

/** Raw values collected by the credit card edit form (all text inputs). */
export interface CreditCardFormData {
  date: string;
  cardNumber: string;
  authorizationNumber: string;
  description: string;
  originalAmount: string;
  amountUyu: string;
  amountUsd: string;
  category: string;
  type: Type;
}
