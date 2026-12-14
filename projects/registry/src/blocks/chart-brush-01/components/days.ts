export interface Day {
  /** An ISO date, such as `2025-03-01`. */
  readonly date: string;
  readonly visitors: number;
}

/** The first and the last day that is shown, as places in the list of days. Both are part of the range. */
export type Range = readonly [from: number, to: number];

const format = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' });
const short = format({ month: 'short', day: 'numeric' });
const month = format({ month: 'short', year: 'numeric' });
const long = format({ month: 'short', day: 'numeric', year: 'numeric' });
const dateOf = (day: Day | undefined) => (day ? new Date(day.date) : undefined);

/** `Mar 3`. A place with no day gives an empty text. */
export function shortDate(day: Day | undefined): string {
  const date = dateOf(day);
  return date ? short.format(date) : '';
}

/** `Mar 2025`. */
export function monthDate(day: Day | undefined): string {
  const date = dateOf(day);
  return date ? month.format(date) : '';
}

/** `Mar 3, 2025`. */
export function longDate(day: Day | undefined): string {
  const date = dateOf(day);
  return date ? long.format(date) : '';
}

/** Whether a date without its year can stand for two days between the places `from` and `to`. */
export const needsYear = (from: number, to: number): boolean => to - from >= 365;

/** `Mar 3 – Jun 12, 2025`. */
export function rangeText(days: readonly Day[], [from, to]: Range): string {
  const [first, last] = [dateOf(days[from]), dateOf(days[to])];
  return first && last ? long.formatRange(first, last) : '';
}
