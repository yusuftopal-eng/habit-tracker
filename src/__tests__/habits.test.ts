import { addDays } from '@/domain/dates';
import {
  completionRate,
  dayProgress,
  describeSchedule,
  dueToday,
  heatmapDays,
  isScheduled,
  streaks,
  weekProgress,
} from '@/domain/habits';
import type { Habit, IsoDate, Log, Schedule } from '@/domain/types';

const MONDAY = '2026-11-30';

function habit(schedule: Schedule = { kind: 'daily' }, extra: Partial<Habit> = {}): Habit {
  return {
    id: 'h',
    name: 'Test',
    emoji: '✅',
    color: '#000',
    schedule,
    target: 1,
    createdAt: '2026-11-01',
    archived: false,
    ...extra,
  };
}

function logOf(days: IsoDate[], count = 1): Log {
  return { h: Object.fromEntries(days.map((d) => [d, count])) };
}

const lastDays = (n: number, until = MONDAY) => Array.from({ length: n }, (_, i) => addDays(until, -i));

describe('daily streaks', () => {
  const h = habit();

  it('counts consecutive done days including today', () => {
    expect(streaks(h, logOf(lastDays(5)), MONDAY)).toEqual({ current: 5, best: 5, unit: 'days' });
  });

  it('does not break the streak because today is not done yet', () => {
    expect(streaks(h, logOf(lastDays(4, addDays(MONDAY, -1))), MONDAY).current).toBe(4);
  });

  it('breaks on a missed day and remembers the best run', () => {
    const days = [...lastDays(2), ...lastDays(6, addDays(MONDAY, -4))]; // done today+yesterday, miss 2 days, 6 before
    expect(streaks(h, logOf(days), MONDAY)).toEqual({ current: 2, best: 6, unit: 'days' });
  });

  it('needs the daily target, not just one check-in', () => {
    const water = habit({ kind: 'daily' }, { target: 8 });
    expect(streaks(water, logOf(lastDays(3), 7), MONDAY).current).toBe(0);
    expect(streaks(water, logOf(lastDays(3), 8), MONDAY).current).toBe(3);
  });

  it('ignores days before the habit existed', () => {
    const fresh = habit({ kind: 'daily' }, { createdAt: addDays(MONDAY, -1) });
    expect(streaks(fresh, logOf(lastDays(10)), MONDAY).best).toBe(2);
  });
});

describe('weekday habits', () => {
  const gym = habit({ kind: 'weekdays', days: [0, 2, 4] }); // Mon, Wed, Fri

  it('skips unscheduled days without breaking the streak', () => {
    // Fri 27, Wed 25, Mon 23 done; Tue/Thu/weekend never scheduled; today (Mon 30) not done yet
    const log = logOf(['2026-11-27', '2026-11-25', '2026-11-23']);
    expect(streaks(gym, log, MONDAY).current).toBe(3);
    expect(isScheduled(gym, '2026-11-24')).toBe(false);
  });

  it('a missed scheduled day breaks it', () => {
    const log = logOf(['2026-11-27', '2026-11-23']); // Wednesday missed
    expect(streaks(gym, log, MONDAY).current).toBe(1);
  });

  it('is only due on its days', () => {
    expect(dueToday([gym], MONDAY)).toHaveLength(1);
    expect(dueToday([gym], '2026-12-01')).toHaveLength(0);
    expect(dueToday([{ ...gym, archived: true }], MONDAY)).toHaveLength(0);
  });
});

describe('weekly habits (N times a week)', () => {
  const run = habit({ kind: 'weekly', times: 3 }, { createdAt: '2026-11-02' }); // created on a Monday

  it('counts weeks that met the target; the current week is in progress', () => {
    const log = logOf([
      '2026-11-03',
      '2026-11-05',
      '2026-11-07', // week of 2 Nov: 3
      '2026-11-10',
      '2026-11-12', // week of 9 Nov: 2 (missed)
      '2026-11-16',
      '2026-11-18',
      '2026-11-20',
      '2026-11-21', // week of 16 Nov: 4
      '2026-11-24',
      '2026-11-26',
      '2026-11-28', // week of 23 Nov: 3
      // week of 30 Nov (current): nothing yet
    ]);
    expect(streaks(run, log, MONDAY)).toEqual({ current: 2, best: 2, unit: 'weeks' });
    expect(weekProgress(run, log, MONDAY)).toEqual({ done: 0, required: 3 });
  });

  it('asks less in the week the habit was created', () => {
    const lateStart = habit({ kind: 'weekly', times: 3 }, { createdAt: '2026-12-05' }); // a Saturday
    expect(weekProgress(lateStart, logOf(['2026-12-05']), '2026-12-05')).toEqual({ done: 1, required: 2 });
  });
});

describe('completion rate', () => {
  it('uses scheduled days only and does not count an unfinished today', () => {
    const h = habit({ kind: 'daily' }, { createdAt: addDays(MONDAY, -9) }); // 10 days incl. today
    const log = logOf(lastDays(6, addDays(MONDAY, -1))); // 6 of the 9 finished days
    expect(completionRate(h, log, MONDAY)).toBeCloseTo(6 / 9);
  });

  it('is null for a habit created today with nothing done', () => {
    expect(completionRate(habit({ kind: 'daily' }, { createdAt: MONDAY }), {}, MONDAY)).toBeNull();
  });

  it('weekly habits: share of the weekly target met', () => {
    const h = habit({ kind: 'weekly', times: 2 }, { createdAt: '2026-11-16' });
    const log = logOf(['2026-11-17', '2026-11-19', '2026-11-25']); // 2/2, then 1/2
    expect(completionRate(h, log, MONDAY)).toBeCloseTo(3 / 4);
  });
});

describe('helpers', () => {
  it('day progress counts due habits only', () => {
    const a = habit({ kind: 'daily' }, { id: 'a' });
    const b = habit({ kind: 'weekdays', days: [1] }, { id: 'b' }); // Tuesdays
    expect(dayProgress([a, b], { a: { [MONDAY]: 1 } }, MONDAY)).toEqual({ done: 1, total: 1 });
  });

  it('heatmap is whole Monday-first weeks ending with this week', () => {
    const weeks = heatmapDays(MONDAY, 3);
    expect(weeks).toHaveLength(3);
    expect(weeks[2][0]).toBe(MONDAY);
    expect(weeks[0][0]).toBe('2026-11-16');
  });

  it('describes schedules in Turkish', () => {
    expect(describeSchedule(habit({ kind: 'weekdays', days: [4, 0, 1, 2, 3] }))).toBe('Hafta içi');
    expect(describeSchedule(habit({ kind: 'weekdays', days: [2, 0] }))).toBe('Pzt, Çar');
    expect(describeSchedule(habit({ kind: 'weekly', times: 3 }))).toBe('Haftada 3 kez');
  });
});
