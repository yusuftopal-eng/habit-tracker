import { isValidIso } from './dates';
import type { Habit, Log, Schedule, Settings, Weekday } from './types';

export interface Backup {
  app: 'habit-tracker';
  version: 1;
  exportedAt: string;
  habits: Habit[];
  log: Log;
  settings: Settings;
}

export function toBackup(habits: Habit[], log: Log, settings: Settings, now = new Date()): string {
  const backup: Backup = { app: 'habit-tracker', version: 1, exportedAt: now.toISOString(), habits, log, settings };
  return JSON.stringify(backup, null, 2);
}

class BackupError extends Error {}

function fail(message: string): never {
  throw new BackupError(message);
}

function schedule(s: unknown, where: string): Schedule {
  const v = s as Record<string, unknown>;
  if (v?.kind === 'daily') return { kind: 'daily' };
  if (v?.kind === 'weekdays' && Array.isArray(v.days) && v.days.length > 0) {
    if (!v.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) fail(`${where}: geçersiz gün listesi`);
    return { kind: 'weekdays', days: [...new Set(v.days as Weekday[])].sort((a, b) => a - b) };
  }
  if (v?.kind === 'weekly' && Number.isInteger(v.times) && (v.times as number) >= 1 && (v.times as number) <= 7) {
    return { kind: 'weekly', times: v.times as number };
  }
  return fail(`${where}: geçersiz program`);
}

/**
 * Parses and validates a backup. Everything is checked before anything is replaced, so a bad file can never
 * leave the app half-imported. Error messages are shown to the user, hence Turkish.
 */
export function fromBackup(text: string): Omit<Backup, 'exportedAt'> {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    return fail('Dosya JSON değil.');
  }
  if (data?.app !== 'habit-tracker') fail('Bu dosya bu uygulamanın yedeği değil.');
  if (data.version !== 1) fail(`Desteklenmeyen yedek sürümü: ${String(data.version)}`);
  if (!Array.isArray(data.habits)) fail('Yedekte alışkanlık listesi yok.');

  const ids = new Set<string>();
  const habits: Habit[] = (data.habits as Record<string, unknown>[]).map((h, i) => {
    const where = `${i + 1}. alışkanlık`;
    if (typeof h.id !== 'string' || !h.id || ids.has(h.id)) fail(`${where}: geçersiz ya da tekrarlanan kimlik`);
    ids.add(h.id);
    if (typeof h.name !== 'string' || !h.name.trim()) fail(`${where}: adı boş`);
    if (!isValidIso(h.createdAt)) fail(`${where}: geçersiz tarih`);
    const target = Number(h.target ?? 1);
    if (!Number.isInteger(target) || target < 1 || target > 100) fail(`${where}: günlük hedef 1-100 arası olmalı`);
    return {
      id: h.id,
      name: h.name.trim().slice(0, 60),
      emoji: typeof h.emoji === 'string' && h.emoji ? h.emoji : '✅',
      color: typeof h.color === 'string' && /^#[0-9a-f]{6}$/i.test(h.color) ? h.color : '#6d5dfc',
      schedule: schedule(h.schedule, where),
      target,
      createdAt: h.createdAt as string,
      archived: Boolean(h.archived),
    };
  });

  const log: Log = {};
  for (const [id, days] of Object.entries((data.log ?? {}) as Record<string, Record<string, unknown>>)) {
    if (!ids.has(id)) continue; // check-ins of a habit that is not in the file
    log[id] = {};
    for (const [day, count] of Object.entries(days ?? {})) {
      if (!isValidIso(day) || !Number.isInteger(count) || (count as number) < 0) fail(`Geçersiz kayıt: ${day}`);
      if ((count as number) > 0) log[id][day] = count as number;
    }
  }

  const hour = Number((data.settings as Settings | undefined)?.dayStartHour ?? 0);
  return {
    app: 'habit-tracker',
    version: 1,
    habits,
    log,
    settings: { dayStartHour: Number.isInteger(hour) && hour >= 0 && hour <= 6 ? hour : 0 },
  };
}

export const isBackupError = (e: unknown): e is Error => e instanceof BackupError;
