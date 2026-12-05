import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TodayScreen from '@/app/(tabs)/index';
import HabitScreen from '@/app/habit/[id]';
import { dayOf } from '@/domain/dates';
import { useHabits } from '@/store/habit-store';

beforeEach(() => useHabits.getState().reset());

const routes = { index: TodayScreen, 'habit/[id]': HabitScreen };

test('creates a weekday habit with a daily target', async () => {
  await renderRouter(routes, { initialUrl: '/habit/new' });

  expect(screen.getByRole('button', { name: 'Ekle' })).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), '  Su iç ');
  await fireEvent.press(screen.getByText('Belirli günler'));
  await fireEvent.press(screen.getByText('Cmt')); // add Saturday to the default weekdays
  await fireEvent.press(screen.getByLabelText('Günde kaç kez (hedef) artır'));
  await fireEvent.press(screen.getByLabelText('Günde kaç kez (hedef) artır'));
  await fireEvent.press(screen.getByText('Ekle'));

  const [habit] = useHabits.getState().habits;
  expect(habit).toMatchObject({ name: 'Su iç', target: 3, schedule: { kind: 'weekdays', days: [0, 1, 2, 3, 4, 5] } });
  expect(screen).toHavePathname('/');
});

test('weekday habit needs at least one day', async () => {
  await renderRouter(routes, { initialUrl: '/habit/new' });
  await fireEvent.changeText(screen.getByLabelText('Alışkanlık adı'), 'Spor');
  await fireEvent.press(screen.getByText('Belirli günler'));
  for (const d of ['Pzt', 'Sal', 'Çar', 'Per', 'Cum']) await fireEvent.press(screen.getByText(d));
  expect(screen.getByText('En az bir gün seç.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Ekle' })).toBeDisabled();
});

test('today screen: tapping the ring checks a habit off and updates progress', async () => {
  const { addHabit } = useHabits.getState();
  const today = dayOf(new Date(), 0);
  const read = addHabit(
    { name: 'Kitap', emoji: '📚', color: '#6d5dfc', schedule: { kind: 'daily' }, target: 1 },
    today,
  );
  addHabit({ name: 'Su', emoji: '💧', color: '#0ea5e9', schedule: { kind: 'daily' }, target: 2 }, today);
  await renderRouter(routes, { initialUrl: '/' });

  expect(screen.getByText('0/2 tamamlandı')).toBeTruthy();
  await fireEvent.press(screen.getByTestId(`tap-${read.id}`));
  expect(screen.getByText('1/2 tamamlandı')).toBeTruthy();
  expect(screen.getByRole('checkbox', { name: 'Kitap, yapıldı' })).toBeChecked();
  expect(useHabits.getState().log[read.id][today]).toBe(1);
});

test('empty state offers demo data', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await fireEvent.press(screen.getByText('Örnek verilerle dene'));
  expect(useHabits.getState().habits.length).toBeGreaterThan(0);
  expect(screen.getByText(/tamamlandı/)).toBeTruthy();
});
