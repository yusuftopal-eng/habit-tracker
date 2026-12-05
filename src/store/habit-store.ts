import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { fromBackup } from '@/domain/backup';
import { dayOf } from '@/domain/dates';
import { demoData } from '@/domain/demo';
import type { Habit, IsoDate, Log, Settings } from '@/domain/types';

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export type HabitInput = Pick<Habit, 'name' | 'emoji' | 'color' | 'schedule' | 'target'>;

interface HabitState {
  habits: Habit[];
  log: Log;
  settings: Settings;
  hydrated: boolean;

  addHabit: (input: HabitInput, today?: IsoDate) => Habit;
  updateHabit: (id: string, input: HabitInput) => void;
  setArchived: (id: string, archived: boolean) => void;
  deleteHabit: (id: string) => void;
  move: (id: string, by: -1 | 1) => void;

  /** Tap: +1 up to the target; when already at target, a tap resets to 0 (so a 1-a-day habit toggles). */
  tap: (id: string, day: IsoDate) => void;
  setCount: (id: string, day: IsoDate, count: number) => void;

  setDayStartHour: (hour: number) => void;
  importBackup: (text: string) => void;
  loadDemo: (today?: IsoDate) => void;
  reset: () => void;
}

const initial = { habits: [] as Habit[], log: {} as Log, settings: { dayStartHour: 0 } };

export const useHabits = create<HabitState>()(
  persist(
    (set, get) => ({
      ...initial,
      hydrated: false,

      addHabit: (input, today = dayOf(new Date(), get().settings.dayStartHour)) => {
        const habit: Habit = { ...input, name: input.name.trim(), id: newId(), createdAt: today, archived: false };
        set((s) => ({ habits: [...s.habits, habit] }));
        return habit;
      },
      updateHabit: (id, input) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...input, name: input.name.trim() } : h)) })),
      setArchived: (id, archived) =>
        set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, archived } : h)) })),
      deleteHabit: (id) =>
        set((s) => {
          const { [id]: _removed, ...log } = s.log;
          return { habits: s.habits.filter((h) => h.id !== id), log };
        }),
      move: (id, by) =>
        set((s) => {
          const i = s.habits.findIndex((h) => h.id === id);
          const j = i + by;
          if (i < 0 || j < 0 || j >= s.habits.length) return s;
          const habits = [...s.habits];
          [habits[i], habits[j]] = [habits[j], habits[i]];
          return { habits };
        }),

      tap: (id, day) => {
        const habit = get().habits.find((h) => h.id === id);
        if (!habit) return;
        const count = get().log[id]?.[day] ?? 0;
        get().setCount(id, day, count >= habit.target ? 0 : count + 1);
      },
      setCount: (id, day, count) =>
        set((s) => {
          const days = { ...s.log[id] };
          if (count > 0) days[day] = Math.min(count, 999);
          else delete days[day];
          return { log: { ...s.log, [id]: days } };
        }),

      setDayStartHour: (hour) => set((s) => ({ settings: { ...s.settings, dayStartHour: hour } })),
      importBackup: (text) => {
        const backup = fromBackup(text); // throws before anything changes
        set({ habits: backup.habits, log: backup.log, settings: backup.settings });
      },
      loadDemo: (today = dayOf(new Date(), get().settings.dayStartHour)) => set(demoData(today)),
      reset: () => set({ ...initial }),
    }),
    {
      name: 'habit-tracker',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ habits, log, settings }) => ({ habits, log, settings }),
      onRehydrateStorage: () => () => useHabits.setState({ hydrated: true }),
    },
  ),
);
