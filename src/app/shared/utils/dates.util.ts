import type { DateRange } from '../../core/components/form/range-date/range-date.component';
import { dateTime } from '../../core/utils/date.util';

const ONE_DAY = 24 * 60 * 60 * 1000;

// Inclusive on both ends; an empty bound means unbounded.
export function inRange(date: Date, range: DateRange | null): boolean {
  if (!range) {
    return true;
  }

  const value = dateTime(date);

  return (
    (range.from ? value >= dateTime(range.from) : true) &&
    (range.to ? value < dateTime(range.to) + ONE_DAY : true)
  );
}
