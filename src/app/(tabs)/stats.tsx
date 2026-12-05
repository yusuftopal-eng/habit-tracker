import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { Heatmap } from '@/components/heatmap';
import { Card, EmptyState, Screen, T } from '@/components/ui';
import { addDays, WEEKDAY_SHORT, weekday } from '@/domain/dates';
import { completionRate, dayProgress, describeSchedule, streaks } from '@/domain/habits';
import type { Habit, IsoDate, Log } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { useHabits } from '@/store/habit-store';

const pct = (r: number | null) => (r === null ? '–' : `${Math.round(r * 100)}%`);

export default function StatsScreen() {
  const today = useToday();
  const habits = useHabits((s) => s.habits).filter((h) => !h.archived);
  const log = useHabits((s) => s.log);

  if (habits.length === 0) {
    return (
      <Screen>
        <T variant="title">İstatistik</T>
        <Card>
          <EmptyState
            icon="stats-chart-outline"
            title="Henüz veri yok"
            hint="Alışkanlık ekleyip işaretledikçe burada seriler ve takvim görünecek."
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <T variant="title">İstatistik</T>
      <Card>
        <T variant="caption" tone="secondary">
          Son 14 gün
        </T>
        <DailyBars habits={habits} log={log} today={today} />
      </Card>
      {habits.map((h) => (
        <HabitStats key={h.id} habit={h} log={log} today={today} />
      ))}
    </Screen>
  );
}

function HabitStats({ habit, log, today }: { habit: Habit; log: Log; today: IsoDate }) {
  const s = streaks(habit, log, today);
  const unit = s.unit === 'weeks' ? 'hafta' : 'gün';
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/habit/[id]', params: { id: habit.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${habit.name} istatistikleri, düzenlemek için dokun`}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontSize: 22 }}>{habit.emoji}</Text>
          <View style={{ flex: 1 }}>
            <T variant="heading" numberOfLines={1}>
              {habit.name}
            </T>
            <T variant="small" tone="secondary">
              {describeSchedule(habit)}
              {habit.target > 1 ? ` · günde ${habit.target}` : ''}
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Metric label="Seri" value={`${s.current} ${unit}`} highlight={s.current > 0 && s.current === s.best} />
          <Metric label="En iyi" value={`${s.best} ${unit}`} />
          <Metric label="Son 30 gün" value={pct(completionRate(habit, log, today, 30))} />
        </View>
        <Heatmap habit={habit} log={log} today={today} />
      </Card>
    </Pressable>
  );
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  const c = useTheme();
  return (
    <View
      style={{
        flex: 1,
        padding: 10,
        borderRadius: 12,
        backgroundColor: highlight ? c.accentSoft : c.background,
        gap: 2,
      }}>
      <T variant="small" tone="secondary">
        {label}
      </T>
      <T variant="heading" tone={highlight ? 'accent' : 'default'} style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </T>
    </View>
  );
}

/** Share of due habits done on each of the last 14 days. */
function DailyBars({ habits, log, today }: { habits: Habit[]; log: Log; today: IsoDate }) {
  const c = useTheme();
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const w = 22;
  const gap = 8;
  const h = 90;
  const width = days.length * (w + gap) - gap;
  return (
    <View accessibilityRole="image" accessibilityLabel="Son 14 günün tamamlanma oranı">
      <Svg width="100%" height={h + 20} viewBox={`0 0 ${width} ${h + 20}`}>
        {days.map((day, i) => {
          const { done, total } = dayProgress(habits, log, day);
          const ratio = total ? done / total : 0;
          const barH = Math.max(3, ratio * h);
          return [
            <Rect key={`bg${day}`} x={i * (w + gap)} y={0} width={w} height={h} rx={6} fill={c.border} opacity={0.5} />,
            <Rect
              key={day}
              x={i * (w + gap)}
              y={h - barH}
              width={w}
              height={barH}
              rx={6}
              fill={c.accent}
              opacity={day === today ? 0.55 : 1}
            />,
            <SvgText
              key={`t${day}`}
              x={i * (w + gap) + w / 2}
              y={h + 16}
              fontSize={11}
              fill={c.textSecondary}
              textAnchor="middle">
              {WEEKDAY_SHORT[weekday(day)].slice(0, 2)}
            </SvgText>,
          ];
        })}
      </Svg>
    </View>
  );
}
