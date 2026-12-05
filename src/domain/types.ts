/** Local calendar day, 'YYYY-MM-DD'. Never a timestamp: a habit belongs to a day, not to a moment. */
export type IsoDate = string;

/** 0 = Monday … 6 = Sunday (weeks start on Monday in Türkiye). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Schedule = { kind: 'daily' } | { kind: 'weekdays'; days: Weekday[] } | { kind: 'weekly'; times: number }; // any days, N times per week

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  schedule: Schedule;
  /** How many times per day counts as done (e.g. 8 glasses of water). */
  target: number;
  createdAt: IsoDate;
  archived: boolean;
}

/** habitId -> day -> count. Days with 0 are removed. */
export type Log = Record<string, Record<IsoDate, number>>;

export interface Settings {
  /** Hour the day rolls over. 4 means 01:30 still counts as the previous day (for night owls). */
  dayStartHour: number;
}
