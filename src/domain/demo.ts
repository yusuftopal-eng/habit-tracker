import { addDays, weekday } from './dates';
import type { Habit, IsoDate, Log } from './types';

/** Deterministic pseudo-random numbers, so demo data (and screenshots) are the same every time. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function demoData(today: IsoDate): { habits: Habit[]; log: Log } {
  const start = addDays(today, -120);
  const habits: Habit[] = [
    {
      id: 'demo-water',
      name: 'Su iç',
      emoji: '💧',
      color: '#0ea5e9',
      schedule: { kind: 'daily' },
      target: 8,
      createdAt: start,
      archived: false,
    },
    {
      id: 'demo-read',
      name: '20 sayfa kitap',
      emoji: '📚',
      color: '#8b5cf6',
      schedule: { kind: 'daily' },
      target: 1,
      createdAt: start,
      archived: false,
    },
    {
      id: 'demo-gym',
      name: 'Spor salonu',
      emoji: '🏋️',
      color: '#f97316',
      schedule: { kind: 'weekdays', days: [0, 2, 4] },
      target: 1,
      createdAt: start,
      archived: false,
    },
    {
      id: 'demo-run',
      name: 'Koşu',
      emoji: '🏃',
      color: '#22c55e',
      schedule: { kind: 'weekly', times: 2 },
      target: 1,
      createdAt: start,
      archived: false,
    },
    {
      id: 'demo-english',
      name: 'İngilizce kelime',
      emoji: '🇬🇧',
      color: '#e11d48',
      schedule: { kind: 'weekdays', days: [0, 1, 2, 3, 4] },
      target: 1,
      createdAt: addDays(today, -40),
      archived: false,
    },
  ];
  const rand = rng(42);
  const log: Log = Object.fromEntries(habits.map((h) => [h.id, {}]));
  for (let i = 120; i >= 1; i--) {
    const day = addDays(today, -i);
    const recent = i < 25; // consistency improves over time, as it does
    if (rand() < (recent ? 0.97 : 0.75)) log['demo-water'][day] = rand() < 0.85 ? 8 : 5 + Math.floor(rand() * 3);
    if (rand() < (recent ? 1 : 0.7)) log['demo-read'][day] = 1;
    if ([0, 2, 4].includes(weekday(day)) && rand() < (recent ? 1 : 0.8)) log['demo-gym'][day] = 1;
    if ([1, 5].includes(weekday(day)) && rand() < 0.85) log['demo-run'][day] = 1;
    if (i <= 40 && weekday(day) < 5 && rand() < 0.9) log['demo-english'][day] = 1;
  }
  log['demo-water'][today] = 5;
  log['demo-read'][today] = 1;
  return { habits, log };
}
