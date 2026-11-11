import { Type } from '../../../shared/enums/type.enum';
import { PaymentStatus } from './payment.interface';

/** Raw values collected by the payment edit form (all text inputs). */
export interface PaymentFormData {
  date: string;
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
