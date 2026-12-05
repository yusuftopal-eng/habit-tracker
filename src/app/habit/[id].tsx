import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Button, Card, Chip, Screen, T } from '@/components/ui';
import { WEEKDAY_SHORT } from '@/domain/dates';
import type { Schedule, Weekday } from '@/domain/types';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/lib/confirm';
import { useHabits } from '@/store/habit-store';

const EMOJIS = [
  '💧',
  '📚',
  '🏃',
  '🏋️',
  '🧘',
  '🚶',
  '🥗',
  '🍎',
  '😴',
  '🦷',
  '💊',
  '✍️',
  '🎸',
  '🧠',
  '🇬🇧',
  '💻',
  '🧹',
  '🌱',
  '📵',
  '☀️',
  '🙏',
  '💰',
  '🚭',
  '❤️',
];
const COLORS = ['#6d5dfc', '#0ea5e9', '#22c55e', '#f97316', '#e11d48', '#eab308', '#14b8a6', '#a855f7'];

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function HabitScreen() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const existing = useHabits((s) => s.habits.find((h) => h.id === id));
  const { addHabit, updateHabit, setArchived, deleteHabit, move } = useHabits();

  const [name, setName] = useState(existing?.name ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? EMOJIS[0]);
  const [color, setColor] = useState(existing?.color ?? COLORS[0]);
  const [kind, setKind] = useState<Schedule['kind']>(existing?.schedule.kind ?? 'daily');
  const [days, setDays] = useState<Weekday[]>(
    existing?.schedule.kind === 'weekdays' ? existing.schedule.days : [0, 1, 2, 3, 4],
  );
  const [times, setTimes] = useState(existing?.schedule.kind === 'weekly' ? existing.schedule.times : 3);
  const [target, setTarget] = useState(existing?.target ?? 1);

  if (!isNew && !existing) {
    return (
      <Screen>
        <T>Bu alışkanlık bulunamadı.</T>
        <Button label="Geri dön" onPress={close} />
      </Screen>
    );
  }

  const schedule: Schedule =
    kind === 'daily' ? { kind } : kind === 'weekdays' ? { kind, days: [...days].sort() } : { kind, times };
  const error = !name.trim() ? 'Bir ad yaz.' : kind === 'weekdays' && days.length === 0 ? 'En az bir gün seç.' : null;

  const save = () => {
    if (error) return;
    const input = { name, emoji, color, schedule, target };
    if (existing) updateHabit(existing.id, input);
    else addHabit(input);
    close();
  };

  const toggleDay = (d: Weekday) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <Screen>
      <Stack.Screen options={{ title: isNew ? 'Yeni alışkanlık' : 'Alışkanlığı düzenle' }} />
      <Card>
        <T variant="caption" tone="secondary">
          Ad
        </T>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Örn. 20 sayfa kitap"
          placeholderTextColor={c.textSecondary}
          maxLength={60}
          autoFocus={isNew}
          accessibilityLabel="Alışkanlık adı"
          style={{ fontSize: 18, color: c.text, borderBottomWidth: 1, borderColor: c.border, paddingVertical: 8 }}
        />
        <T variant="caption" tone="secondary">
          Simge
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {EMOJIS.map((e) => (
            <Pressable
              key={e}
              onPress={() => setEmoji(e)}
              accessibilityRole="button"
              accessibilityState={{ selected: e === emoji }}
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: e === emoji ? color + '33' : c.background,
                borderWidth: e === emoji ? 2 : 0,
                borderColor: color,
              }}>
              <Text style={{ fontSize: 22 }}>{e}</Text>
            </Pressable>
          ))}
        </View>
        <T variant="caption" tone="secondary">
          Renk
        </T>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {COLORS.map((col) => (
            <Pressable
              key={col}
              onPress={() => setColor(col)}
              accessibilityRole="button"
              accessibilityLabel={`Renk ${col}`}
              accessibilityState={{ selected: col === color }}
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: col,
                borderWidth: col === color ? 3 : 0,
                borderColor: c.text,
              }}
            />
          ))}
        </View>
      </Card>

      <Card>
        <T variant="caption" tone="secondary">
          Ne sıklıkla?
        </T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Her gün" selected={kind === 'daily'} onPress={() => setKind('daily')} />
          <Chip label="Belirli günler" selected={kind === 'weekdays'} onPress={() => setKind('weekdays')} />
          <Chip label="Haftada X kez" selected={kind === 'weekly'} onPress={() => setKind('weekly')} />
        </View>
        {kind === 'weekdays' && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {WEEKDAY_SHORT.map((label, d) => (
              <Chip
                key={label}
                label={label}
                selected={days.includes(d as Weekday)}
                onPress={() => toggleDay(d as Weekday)}
              />
            ))}
          </View>
        )}
        {kind === 'weekly' && <Stepper label="Haftada kaç gün" value={times} min={1} max={7} onChange={setTimes} />}
        <Stepper label="Günde kaç kez (hedef)" value={target} min={1} max={50} onChange={setTarget} />
        <T variant="small" tone="secondary">
          {target > 1
            ? `Her dokunuş sayacı 1 artırır; ${target}'e ulaşınca gün tamamlanır.`
            : 'Bir dokunuş günü tamamlar.'}
        </T>
      </Card>

      {error && name.length > 0 && (
        <T tone="expense" variant="small">
          {error}
        </T>
      )}
      <Button label={isNew ? 'Ekle' : 'Kaydet'} icon="checkmark" onPress={save} disabled={!!error} />

      {existing && (
        <Card>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Button label="Yukarı" icon="arrow-up" kind="secondary" onPress={() => move(existing.id, -1)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label="Aşağı" icon="arrow-down" kind="secondary" onPress={() => move(existing.id, 1)} />
            </View>
          </View>
          <Button
            label={existing.archived ? 'Arşivden çıkar' : 'Arşivle (geçmiş korunur)'}
            icon="archive-outline"
            kind="secondary"
            onPress={() => {
              setArchived(existing.id, !existing.archived);
              close();
            }}
          />
          <Button
            label="Sil"
            icon="trash-outline"
            kind="danger"
            onPress={async () => {
              if (await confirm('Silinsin mi?', `${existing.name} ve tüm geçmişi kalıcı olarak silinecek.`, 'Sil')) {
                deleteHabit(existing.id);
                close();
              }
            }}
          />
        </Card>
      )}
    </Screen>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const c = useTheme();
  const btn = (text: string, next: number, a11y: string) => (
    <Pressable
      onPress={() => onChange(Math.min(max, Math.max(min, next)))}
      disabled={next < min || next > max}
      accessibilityRole="button"
      accessibilityLabel={a11y}
      style={{
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: c.border,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: next < min || next > max ? 0.35 : 1,
      }}>
      <T variant="heading">{text}</T>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <T style={{ flex: 1 }}>{label}</T>
      {btn('−', value - 1, `${label} azalt`)}
      <T
        variant="heading"
        style={{ minWidth: 24, textAlign: 'center', fontVariant: ['tabular-nums'] }}
        accessibilityLabel={`${label}: ${value}`}>
        {value}
      </T>
      {btn('+', value + 1, `${label} artır`)}
    </View>
  );
}
