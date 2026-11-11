import { Type } from '../../../shared/enums/type.enum';

export type PaymentStatus = 'procesado' | 'error';

export interface Payment {
  id: string;
  date: Date;
  transactionType: string;
  referenceNumber: string;
  concept: string;
  category: string;
  type: Type;
  origin: string;
  destination: string;
  status: PaymentStatus;
  amount: string;
}
