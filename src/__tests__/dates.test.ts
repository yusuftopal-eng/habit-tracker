import { addDays, dayOf, diffDays, isValidIso, weekday, weekStart } from '@/domain/dates';

describe('dates', () => {
  it('rolls the day over at the configured hour', () => {
    expect(dayOf(new Date(2026, 10, 30, 1, 30), 0)).toBe('2026-11-30');
    expect(dayOf(new Date(2026, 10, 30, 1, 30), 4)).toBe('2026-11-29');
    expect(dayOf(new Date(2026, 10, 30, 4, 0), 4)).toBe('2026-11-30');
    expect(dayOf(new Date(2026, 0, 1, 2, 0), 4)).toBe('2025-12-31');
  });

  it('adds days across months, years and leap days', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-29', -1)).toBe('2026-03-28'); // a DST weekend in Europe
    expect(diffDays('2027-01-01', '2026-12-25')).toBe(7);
  });

  it('uses Monday-first weeks', () => {
    expect(weekday('2026-11-30')).toBe(0); // Monday
    expect(weekday('2026-12-06')).toBe(6); // Sunday
    expect(weekStart('2026-12-06')).toBe('2026-11-30');
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
  });

  it('validates ISO days', () => {
    expect(isValidIso('2026-02-28')).toBe(true);
    expect(isValidIso('2026-02-30')).toBe(false);
    expect(isValidIso('30.11.2026')).toBe(false);
    expect(isValidIso(20261130)).toBe(false);
  });
});
