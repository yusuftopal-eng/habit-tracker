import { View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';

import { diffDays, WEEKDAY_SHORT } from '@/domain/dates';
import { countOn, heatmapDays, isScheduled } from '@/domain/habits';
import type { Habit, IsoDate, Log } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';

/** GitHub-style calendar: one column per week, Monday at the top. Faint cells are days the habit was not due. */
export function Heatmap({ habit, log, today, weeks = 17 }: { habit: Habit; log: Log; today: IsoDate; weeks?: number }) {
  const c = useTheme();
  const cell = 13;
  const gap = 3;
  const left = 26;
  const columns = heatmapDays(today, weeks);
  const width = left + weeks * (cell + gap);
  const height = 7 * (cell + gap);
  return (
    <View accessibilityRole="image" accessibilityLabel={`${habit.name} son ${weeks} hafta`}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[0, 2, 4].map((d) => (
          <SvgText key={d} x={0} y={d * (cell + gap) + cell - 2} fontSize={9} fill={c.textSecondary}>
            {WEEKDAY_SHORT[d]}
          </SvgText>
        ))}
        {columns.map((days, w) =>
          days.map((day, d) => {
            const future = diffDays(day, today) > 0;
            const before = diffDays(day, habit.createdAt) < 0;
            const ratio = Math.min(1, countOn(log, habit.id, day) / habit.target);
            const due = isScheduled(habit, day);
            let fill = c.border;
            let opacity = 1;
            if (future || before) opacity = 0.25;
            else if (ratio > 0) {
              fill = habit.color;
              opacity = 0.35 + 0.65 * ratio;
            } else if (!due) opacity = 0.4;
            return (
              <Rect
                key={day}
                x={left + w * (cell + gap)}
                y={d * (cell + gap)}
                width={cell}
                height={cell}
                rx={3}
                fill={fill}
                opacity={opacity}
              />
            );
          }),
        )}
      </Svg>
    </View>
  );
}
