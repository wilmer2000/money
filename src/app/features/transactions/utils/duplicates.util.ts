import { amountKey } from '../../../core/utils/amount.util';
import { dateOnly } from '../../../core/utils/date.util';
import { DuplicateGroup } from '../interfaces/duplicate-group.interface';
import { DuplicateMatch } from '../interfaces/duplicate-match.interface';
import { UploadSplit } from '../interfaces/upload-split.interface';
import { Transaction } from '../interfaces/transaction.interface';

// Two rows are the same transaction when date, reference, debit, credit and
// balance match. Each field is normalized first so different textual formats
// (epoch/ISO/dd-mm-yyyy dates, "1.234,56" or "1234.56" amounts) still compare
// equal.
export function normalizeReference(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

export function duplicateKey(transaction: Transaction): string {
  const day = dateOnly(transaction.date) || String(transaction.date ?? '').trim();

  return [
    day,
    normalizeReference(transaction.reference),
    amountKey(transaction.debit),
    amountKey(transaction.credit),
    amountKey(transaction.balance),
  ].join('|');
}

export function findDuplicateGroups(rows: readonly Transaction[]): DuplicateGroup[] {
  const groups = new Map<string, Transaction[]>();

  for (const row of rows) {
    const key = duplicateKey(row);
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

// Splits a parsed CSV into rows that can be saved and rows that collide with the
// database or with another row of the same file. The first occurrence inside the
// CSV wins, so only one copy of each repeated row is imported.
export function splitUploadRows(
  rows: readonly Transaction[],
  existing: readonly Transaction[],
): UploadSplit {
  const stored = new Set(existing.map(duplicateKey));
  const seen = new Set<string>();
  const fresh: Transaction[] = [];
  const duplicates: DuplicateMatch[] = [];

  for (const row of rows) {
    const key = duplicateKey(row);

    if (seen.has(key)) {
      duplicates.push({ transaction: row, origin: 'csv' });
      continue;
    }

    if (stored.has(key)) {
      duplicates.push({ transaction: row, origin: 'database' });
      continue;
    }

    seen.add(key);
    fresh.push(row);
  }

  return { fresh, duplicates };
}
