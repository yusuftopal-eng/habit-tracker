import { useHabits } from '@/store/habit-store';

const input = { name: 'Su iç', emoji: '💧', color: '#0ea5e9', schedule: { kind: 'daily' as const }, target: 3 };

beforeEach(() => useHabits.getState().reset());

describe('habit store', () => {
  it('adds habits created on the given day', () => {
    const h = useHabits.getState().addHabit({ ...input, name: '  Su iç  ' }, '2026-11-30');
    expect(h).toMatchObject({ name: 'Su iç', createdAt: '2026-11-30', archived: false });
    expect(useHabits.getState().habits).toHaveLength(1);
  });

  it('tap counts up to the target, then resets', () => {
    const { id } = useHabits.getState().addHabit(input, '2026-11-30');
    const tap = () => useHabits.getState().tap(id, '2026-11-30');
    const count = () => useHabits.getState().log[id]?.['2026-11-30'];
    tap();
    tap();
    expect(count()).toBe(2);
    tap();
    expect(count()).toBe(3);
    tap();
    expect(count()).toBeUndefined(); // zero counts are not stored
  });

  it('deleting a habit deletes its history; archiving keeps it', () => {
    const s = useHabits.getState();
    const a = s.addHabit(input, '2026-11-30');
    const b = s.addHabit({ ...input, name: 'Kitap' }, '2026-11-30');
    s.setCount(a.id, '2026-11-30', 2);
    s.setCount(b.id, '2026-11-30', 1);
    s.setArchived(b.id, true);
    s.deleteHabit(a.id);
    const after = useHabits.getState();
    expect(after.habits.map((h) => h.id)).toEqual([b.id]);
    expect(after.log[a.id]).toBeUndefined();
    expect(after.log[b.id]).toEqual({ '2026-11-30': 1 });
    expect(after.habits[0].archived).toBe(true);
  });

  it('reorders', () => {
    const s = useHabits.getState();
    const a = s.addHabit(input, '2026-11-30');
    const b = s.addHabit({ ...input, name: 'B' }, '2026-11-30');
    s.move(b.id, -1);
    expect(useHabits.getState().habits.map((h) => h.id)).toEqual([b.id, a.id]);
    s.move(b.id, -1); // already first: no change
    expect(useHabits.getState().habits[0].id).toBe(b.id);
  });

  it('a failed import changes nothing', () => {
    const s = useHabits.getState();
    s.addHabit(input, '2026-11-30');
    expect(() => s.importBackup('{"app":"habit-tracker","version":1,"habits":[{"id":"x"}]}')).toThrow();
    expect(useHabits.getState().habits).toHaveLength(1);
  });

  it('loads demo data', () => {
    useHabits.getState().loadDemo('2026-11-30');
    expect(useHabits.getState().habits.length).toBeGreaterThan(3);
    expect(useHabits.getState().log['demo-read']['2026-11-30']).toBe(1);
  });
});
