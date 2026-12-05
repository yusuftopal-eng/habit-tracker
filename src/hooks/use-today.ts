import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayOf } from '@/domain/dates';
import type { IsoDate } from '@/domain/types';
import { useHabits } from '@/store/habit-store';

/** The current habit day; updates when midnight (or the configured roll-over hour) passes or the app returns. */
export function useToday(): IsoDate {
  const hour = useHabits((s) => s.settings.dayStartHour);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && setNow(Date.now()));
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return dayOf(new Date(now), hour);
}
