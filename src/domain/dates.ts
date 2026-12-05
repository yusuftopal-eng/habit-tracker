import type { IsoDate, Weekday } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toIso(d: Date): IsoDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The habit day for a moment: before `dayStartHour` it is still yesterday. */
export function dayOf(now: Date = new Date(), dayStartHour = 0): IsoDate {
  const shifted = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours() - dayStartHour,
    now.getMinutes(),
  );
  return toIso(shifted);
}

// Day arithmetic in UTC so daylight-saving changes can never skip or repeat a day.
const utc = (iso: IsoDate) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const DAY_MS = 86_400_000;

export function addDays(iso: IsoDate, days: number): IsoDate {
  const d = new Date(utc(iso) + days * DAY_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function diffDays(a: IsoDate, b: IsoDate): number {
  return Math.round((utc(a) - utc(b)) / DAY_MS);
}

export function weekday(iso: IsoDate): Weekday {
  return ((new Date(utc(iso)).getUTCDay() + 6) % 7) as Weekday;
}

export function weekStart(iso: IsoDate): IsoDate {
  return addDays(iso, -weekday(iso));
}

export function isValidIso(value: unknown): value is IsoDate {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;
}

export const WEEKDAY_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

export function formatLong(iso: IsoDate): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}
