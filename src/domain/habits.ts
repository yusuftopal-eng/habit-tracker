import { addDays, diffDays, weekday, weekStart } from './dates';
import type { Habit, IsoDate, Log } from './types';

export const countOn = (log: Log, habitId: string, day: IsoDate) => log[habitId]?.[day] ?? 0;
export const isDone = (habit: Habit, log: Log, day: IsoDate) => countOn(log, habit.id, day) >= habit.target;

/** Is the habit expected on this day? Weekly habits can be done on any day. */
export function isScheduled(habit: Habit, day: IsoDate): boolean {
  if (diffDays(day, habit.createdAt) < 0) return false;
  const s = habit.schedule;
  return s.kind === 'weekdays' ? s.days.includes(weekday(day)) : true;
}

/** Days of the week a weekly habit must be done; fewer in the week it was created. */
function weeklyRequirement(habit: Habit, monday: IsoDate): number {
  if (habit.schedule.kind !== 'weekly') return 0;
  const available = 7 - Math.max(0, diffDays(habit.createdAt, monday));
  return Math.max(1, Math.min(habit.schedule.times, available));
}

function doneDaysInWeek(habit: Habit, log: Log, monday: IsoDate, until?: IsoDate): number {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const day = addDays(monday, i);
    if (until && diffDays(day, until) > 0) break;
    if (isDone(habit, log, day)) n++;
  }
  return n;
}

export interface WeekProgress {
  done: number;
  required: number;
}

export function weekProgress(habit: Habit, log: Log, today: IsoDate): WeekProgress {
  const monday = weekStart(today);
  return { done: doneDaysInWeek(habit, log, monday, today), required: weeklyRequirement(habit, monday) };
}

/** Habits to show on the "today" screen, in their stored order. */
export function dueToday(habits: Habit[], today: IsoDate): Habit[] {
  return habits.filter((h) => !h.archived && isScheduled(h, today));
}

export interface Streaks {
  current: number;
  best: number;
  /** 'days' for daily/weekday habits, 'weeks' for N-times-a-week habits. */
  unit: 'days' | 'weeks';
}

/**
 * Streaks count scheduled days in a row that were done. Unscheduled days (a Mon/Wed/Fri habit on a Tuesday)
 * neither extend nor break a streak, and today only breaks it once today is over: at 9 am a habit you have
 * not done yet still shows yesterday's streak.
 */
export function streaks(habit: Habit, log: Log, today: IsoDate): Streaks {
  return habit.schedule.kind === 'weekly' ? weeklyStreaks(habit, log, today) : dailyStreaks(habit, log, today);
}

function dailyStreaks(habit: Habit, log: Log, today: IsoDate): Streaks {
  let best = 0;
  let run = 0;
  for (let day = habit.createdAt; diffDays(day, today) <= 0; day = addDays(day, 1)) {
    if (!isScheduled(habit, day)) continue;
    if (isDone(habit, log, day)) best = Math.max(best, ++run);
    else if (day !== today) run = 0;
  }
  const current = run; // the run still open at the end of the walk
  return { current, best, unit: 'days' };
}

function weeklyStreaks(habit: Habit, log: Log, today: IsoDate): Streaks {
  let best = 0;
  let run = 0;
  const thisWeek = weekStart(today);
  for (let monday = weekStart(habit.createdAt); diffDays(monday, thisWeek) <= 0; monday = addDays(monday, 7)) {
    const met = doneDaysInWeek(habit, log, monday, today) >= weeklyRequirement(habit, monday);
    if (met) best = Math.max(best, ++run);
    else if (monday !== thisWeek) run = 0; // the current week is still in progress
  }
  return { current: run, best, unit: 'weeks' };
}

/**
 * Share of scheduled days done over the last `days` days (or since the habit was created). Today only counts
 * once it is done, so the rate does not drop every morning. Weekly habits: share of the weekly target met.
 */
export function completionRate(habit: Habit, log: Log, today: IsoDate, days = 30): number | null {
  const from =
    diffDays(habit.createdAt, addDays(today, -(days - 1))) > 0 ? habit.createdAt : addDays(today, -(days - 1));
  if (habit.schedule.kind === 'weekly') {
    let got = 0;
    let need = 0;
    for (let monday = weekStart(from); diffDays(monday, today) <= 0; monday = addDays(monday, 7)) {
      const required = weeklyRequirement(habit, monday);
      const done = doneDaysInWeek(habit, log, monday, today);
      if (monday === weekStart(today) && done < required) continue; // week in progress
      got += Math.min(done, required);
      need += required;
    }
    return need ? got / need : null;
  }
  let scheduled = 0;
  let done = 0;
  for (let day = from; diffDays(day, today) <= 0; day = addDays(day, 1)) {
    if (!isScheduled(habit, day)) continue;
    const ok = isDone(habit, log, day);
    if (day === today && !ok) continue;
    scheduled++;
    if (ok) done++;
  }
  return scheduled ? done / scheduled : null;
}

/** Share of today's due habits that are done (0..1), for the progress ring. */
export function dayProgress(habits: Habit[], log: Log, day: IsoDate): { done: number; total: number } {
  const due = dueToday(habits, day);
  return { done: due.filter((h) => isDone(h, log, day)).length, total: due.length };
}

/** Last `weeks` full weeks ending with the current one, Monday-first, for the heatmap. */
export function heatmapDays(today: IsoDate, weeks = 17): IsoDate[][] {
  const first = addDays(weekStart(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)));
}

export function describeSchedule(habit: Habit): string {
  const s = habit.schedule;
  if (s.kind === 'daily') return 'Her gün';
  if (s.kind === 'weekly') return `Haftada ${s.times} kez`;
  const names = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const days = [...s.days].sort((a, b) => a - b);
  if (days.join() === '0,1,2,3,4') return 'Hafta içi';
  if (days.join() === '5,6') return 'Hafta sonu';
  return days.map((d) => names[d]).join(', ');
}
