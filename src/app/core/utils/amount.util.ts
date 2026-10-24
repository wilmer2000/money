// Normalizes the amount representations found in the app and in the imported
// CSVs: numbers, plain decimals and localized text such as "1.234,56",
// "$1,234.56" or "(1.234,56)" (negative). Values are rounded to two decimals so
// amounts differing only in float noise compare as equal.
const WRAPPED_NEGATIVE = /^\(.*\)$/;
const GROUPED = /^[1-9]\d{0,2}([.,]\d{3})+$/;
const CLEAN = /[^0-9.,]/g;

export function parseAmount(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? round(value) : 0;
  }

  if (value === null || value === undefined) {
    return 0;
  }

  const text = String(value).trim();

  if (text === '') {
    return 0;
  }

  const negative = WRAPPED_NEGATIVE.test(text) || text.includes('-');
  const clean = text.replace(CLEAN, '');

  if (!/\d/.test(clean)) {
    return 0;
  }

  const amount = toNumber(clean) * (negative ? -1 : 1);

  return Number.isFinite(amount) ? round(amount) : 0;
}

export function amountKey(value: unknown): string {
  return parseAmount(value).toFixed(2);
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function toNumber(text: string): number {
  const lastDot = text.lastIndexOf('.');
  const lastComma = text.lastIndexOf(',');

  if (lastDot !== -1 && lastComma !== -1) {
    // Whichever separator appears last is the decimal one.
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';

    return Number(text.split(thousands).join('').replace(decimal, '.'));
  }

  const separator = lastComma !== -1 ? ',' : '.';

  if (!text.includes(separator)) {
    return Number(text);
  }

  // "1.234" / "1,234" are thousands groups; "1.5" / "1,5" are decimals.
  if (GROUPED.test(text)) {
    return Number(text.split(separator).join(''));
  }

  return Number(text.replace(separator, '.'));
}
