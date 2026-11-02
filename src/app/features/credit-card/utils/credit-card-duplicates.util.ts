import { amountKey } from '../../../core/utils/amount.util';
import { dateOnly } from '../../../core/utils/date.util';
import { CreditCard } from '../interfaces/credit-card.interface';

export interface CreditCardDuplicateGroup {
  key: string;
  rows: CreditCard[];
}

// Two charges are the same when date, card, authorization and amounts match;
// the description is left out because the issuer may word it differently.
export function creditCardDuplicateKey(creditCard: CreditCard): string {
  const day = dateOnly(creditCard.date) || String(creditCard.date ?? '').trim();

  return [
    day,
    creditCard.cardNumber.trim(),
    creditCard.authorizationNumber.trim(),
    amountKey(creditCard.originalAmount),
    amountKey(creditCard.amountUyu),
    amountKey(creditCard.amountUsd),
  ].join('|');
}

export function findCreditCardDuplicateGroups(
  rows: readonly CreditCard[],
): CreditCardDuplicateGroup[] {
  const groups = new Map<string, CreditCard[]>();

  for (const row of rows) {
    const key = creditCardDuplicateKey(row);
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
export function freshCreditCardRows(
  rows: readonly CreditCard[],
  existing: readonly CreditCard[],
): CreditCard[] {
  const stored = new Set(existing.map(creditCardDuplicateKey));
  const seen = new Set<string>();
  const fresh: CreditCard[] = [];

  for (const row of rows) {
    const key = creditCardDuplicateKey(row);

    if (stored.has(key) || seen.has(key)) {
      continue;
    }

    seen.add(key);
    fresh.push(row);
  }

  return fresh;
}
