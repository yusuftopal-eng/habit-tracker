import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AddButton } from '@/components/fab';
import { HabitRow } from '@/components/habit-row';
import { ProgressRing } from '@/components/progress-ring';
import { Button, Card, EmptyState, Screen, T } from '@/components/ui';
import { formatLong } from '@/domain/dates';
import { dayProgress, dueToday, isDone } from '@/domain/habits';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { useHabits } from '@/store/habit-store';

const GREETING = (done: number, total: number) => {
  if (total === 0) return 'Bugün planlı alışkanlık yok.';
  if (done === total) return 'Hepsi tamam. Harika gün! 🎉';
  if (done === 0) return 'Güne küçük bir adımla başla.';
  return `${total - done} tane kaldı.`;
};

export default function TodayScreen() {
  const c = useTheme();
  const today = useToday();
  const habits = useHabits((s) => s.habits);
  const log = useHabits((s) => s.log);
  const loadDemo = useHabits((s) => s.loadDemo);
  const [showOthers, setShowOthers] = useState(false);

  const active = habits.filter((h) => !h.archived);
  const due = dueToday(habits, today);
  const others = active.filter((h) => !due.includes(h));
  const { done, total } = dayProgress(habits, log, today);
  // Done habits sink to the bottom, otherwise the stored order is kept.
  const ordered = [...due].sort((a, b) => Number(isDone(a, log, today)) - Number(isDone(b, log, today)));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={{ gap: 2 }}>
          <T variant="caption" tone="secondary">
            {formatLong(today)}
          </T>
          <T variant="title">Bugün</T>
        </View>

        {active.length === 0 ? (
          <Card>
            <EmptyState
              icon="leaf-outline"
              title="İlk alışkanlığını ekle"
              hint="Küçük başla: günde bir bardak fazla su, 10 sayfa kitap, 5 dakika yürüyüş."
            />
            <Button
              label="Alışkanlık ekle"
              icon="add"
              onPress={() => router.push({ pathname: '/habit/[id]', params: { id: 'new' } })}
            />
            <Button label="Örnek verilerle dene" kind="secondary" onPress={() => loadDemo()} />
          </Card>
        ) : (
          <>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <ProgressRing ratio={total ? done / total : 0} size={64} stroke={7} label={`${done}/${total} tamamlandı`}>
                <T variant="heading" style={{ fontVariant: ['tabular-nums'] }}>
                  {total ? Math.round((done / total) * 100) : 0}%
                </T>
              </ProgressRing>
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="heading">
                  {done}/{total} tamamlandı
                </T>
                <T tone="secondary" variant="small">
                  {GREETING(done, total)}
                </T>
              </View>
            </Card>

            <View style={{ gap: 10 }}>
              {ordered.map((h) => (
                <HabitRow key={h.id} habit={h} log={log} today={today} />
              ))}
            </View>

            {others.length > 0 && (
              <View style={{ gap: 10 }}>
                <Pressable onPress={() => setShowOthers((v) => !v)} accessibilityRole="button">
                  <T variant="caption" tone="accent">
                    {showOthers ? '▾' : '▸'} Bugün planlı olmayanlar ({others.length})
                  </T>
                </Pressable>
                {showOthers && others.map((h) => <HabitRow key={h.id} habit={h} log={log} today={today} />)}
              </View>
            )}
            <T variant="small" tone="secondary" style={{ textAlign: 'center', color: c.textSecondary }}>
              Daireye dokun: işaretle. Satıra dokun: düzenle.
            </T>
          </>
        )}
      </Screen>
      {active.length > 0 && <AddButton />}
    </View>
  );
}
