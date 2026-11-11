import { dateOnly } from '../../../core/utils/date.util';
import { Payment } from '../interfaces/payment.interface';

export interface PaymentDuplicateGroup {
  key: string;
  rows: Payment[];
}

// Two payments are the same when date, reference and amount match.
export function paymentDuplicateKey(payment: Payment): string {
  const day = dateOnly(payment.date) || String(payment.date ?? '').trim();

  return [day, payment.referenceNumber.trim(), payment.amount.trim()].join('|');
}

export function findPaymentDuplicateGroups(rows: readonly Payment[]): PaymentDuplicateGroup[] {
  const groups = new Map<string, Payment[]>();

  for (const row of rows) {
    const key = paymentDuplicateKey(row);
    const group = groups.get(key);

    if (group) {
      group.push(row);
    } else {
      groups.set(key, [row]);
    }
  }

  return [...groups.entries()]
    .filter(([, groupRows]) => groupRows.length > 1)
    .map(([key, groupRows]) => ({ key, rows: groupRows }));
}

// Rows already stored or repeated inside the CSV keep their first occurrence.
export function freshPaymentRows(
  rows: readonly Payment[],
  existing: readonly Payment[],
): Payment[] {
  const stored = new Set(existing.map(paymentDuplicateKey));
  const seen = new Set<string>();
  const fresh: Payment[] = [];

  for (const row of rows) {
    const key = paymentDuplicateKey(row);

    if (stored.has(key) || seen.has(key)) {
      continue;
    }

    seen.add(key);
    fresh.push(row);
  }

  return fresh;
}
