import { Type } from '../../../shared/enums/type.enum';

export interface CreditCard {
  id: string;
  date: Date;
  cardNumber: string;
  authorizationNumber: string;
  description: string;
  originalAmount: number;
  amountUyu: number;
  amountUsd: number;
  category: string;
  type: Type;
}
