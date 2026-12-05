import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { addDays } from '@/domain/dates';
import { countOn, describeSchedule, isDone, isScheduled, streaks, weekProgress } from '@/domain/habits';
import type { Habit, IsoDate, Log } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useHabits } from '@/store/habit-store';

import { ProgressRing } from './progress-ring';
import { T } from './ui';

export function HabitRow({ habit, log, today }: { habit: Habit; log: Log; today: IsoDate }) {
  const c = useTheme();
  const tap = useHabits((s) => s.tap);
  const count = countOn(log, habit.id, today);
  const done = isDone(habit, log, today);
  const { current, unit } = streaks(habit, log, today);
  const week = habit.schedule.kind === 'weekly' ? weekProgress(habit, log, today) : null;

  const detail = [
    week ? `Bu hafta ${week.done}/${week.required}` : describeSchedule(habit),
    current > 0 ? `🔥 ${current} ${unit === 'weeks' ? 'hafta' : 'gün'}` : null,
  ]
    .filter(Boolean)
    .join('  ·  ');

  const label =
    habit.target > 1 ? `${habit.name}, ${count}/${habit.target}` : `${habit.name}, ${done ? 'yapıldı' : 'yapılmadı'}`;

  return (
    <View style={[styles.row, { backgroundColor: c.card, borderColor: c.border }]}>
      <Pressable
        style={styles.main}
        onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
        accessibilityRole="button"
        accessibilityLabel={`${habit.name} düzenle`}>
        <View style={[styles.emoji, { backgroundColor: habit.color + '22' }]}>
          <Text style={{ fontSize: 22 }}>{habit.emoji}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="heading" numberOfLines={1} style={done ? { opacity: 0.6 } : undefined}>
            {habit.name}
          </T>
          <T variant="small" tone="secondary" numberOfLines={1}>
            {detail}
          </T>
          <WeekStrip habit={habit} log={log} today={today} />
        </View>
      </Pressable>
      <Pressable
        onPress={() => tap(habit.id, today)}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={label}
        accessibilityHint={habit.target > 1 ? 'Bir kez dokunmak sayacı bir artırır' : undefined}
        testID={`tap-${habit.id}`}>
        <ProgressRing ratio={count / habit.target} size={48} stroke={4} color={habit.color}>
          {done ? (
            <View style={[styles.check, { backgroundColor: habit.color }]}>
              <Ionicons name="checkmark" size={22} color="#fff" />
            </View>
          ) : habit.target > 1 ? (
            <T variant="small" style={{ fontWeight: '700', fontVariant: ['tabular-nums'] }}>
              {count}/{habit.target}
            </T>
          ) : null}
        </ProgressRing>
      </Pressable>
    </View>
  );
}

/** The last seven days at a glance; hollow squares are days the habit was not due. */
function WeekStrip({ habit, log, today }: { habit: Habit; log: Log; today: IsoDate }) {
  const c = useTheme();
  return (
    <View style={styles.strip} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => {
        const ratio = Math.min(1, countOn(log, habit.id, day) / habit.target);
        const due = isScheduled(habit, day);
        return (
          <View
            key={day}
            style={[
              styles.day,
              {
                backgroundColor: ratio > 0 ? habit.color : due ? c.border : 'transparent',
                opacity: ratio > 0 ? 0.4 + 0.6 * ratio : 1,
                borderColor: c.border,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    paddingRight: 14,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  emoji: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  check: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', gap: 3, marginTop: 4 },
  day: { width: 10, height: 10, borderRadius: 3, borderWidth: StyleSheet.hairlineWidth },
});
