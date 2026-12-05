import { fromBackup, isBackupError, toBackup } from '@/domain/backup';
import { demoData } from '@/domain/demo';

describe('backup', () => {
  const { habits, log } = demoData('2026-11-30');

  it('round-trips', () => {
    const text = toBackup(habits, log, { dayStartHour: 4 }, new Date('2026-11-30T10:00:00Z'));
    const back = fromBackup(text);
    expect(back.habits).toEqual(habits);
    expect(back.log).toEqual(log);
    expect(back.settings).toEqual({ dayStartHour: 4 });
  });

  it.each([
    ['not json', 'JSON değil'],
    ['{"app":"other"}', 'bu uygulamanın'],
    ['{"app":"habit-tracker","version":9,"habits":[]}', 'sürümü'],
    [
      '{"app":"habit-tracker","version":1,"habits":[{"id":"a","name":" ","createdAt":"2026-11-01","schedule":{"kind":"daily"}}]}',
      'adı boş',
    ],
    [
      '{"app":"habit-tracker","version":1,"habits":[{"id":"a","name":"x","createdAt":"2026-02-30","schedule":{"kind":"daily"}}]}',
      'tarih',
    ],
    [
      '{"app":"habit-tracker","version":1,"habits":[{"id":"a","name":"x","createdAt":"2026-11-01","schedule":{"kind":"weekly","times":9}}]}',
      'program',
    ],
    [
      '{"app":"habit-tracker","version":1,"habits":[{"id":"a","name":"x","createdAt":"2026-11-01","schedule":{"kind":"daily"}},{"id":"a","name":"y","createdAt":"2026-11-01","schedule":{"kind":"daily"}}]}',
      'tekrarlanan',
    ],
    [
      '{"app":"habit-tracker","version":1,"habits":[{"id":"a","name":"x","createdAt":"2026-11-01","schedule":{"kind":"daily"}}],"log":{"a":{"2026-11-02":-1}}}',
      'Geçersiz kayıt',
    ],
  ])('rejects %s', (text, message) => {
    expect.assertions(2);
    try {
      fromBackup(text);
    } catch (e) {
      expect(isBackupError(e)).toBe(true);
      expect((e as Error).message).toContain(message);
    }
  });

  it('cleans what it can: unknown log ids, zero counts, bad colours, settings out of range', () => {
    const text = JSON.stringify({
      app: 'habit-tracker',
      version: 1,
      habits: [
        {
          id: 'a',
          name: '  Yürüyüş ',
          createdAt: '2026-11-01',
          schedule: { kind: 'weekdays', days: [4, 0, 4] },
          color: 'red',
        },
      ],
      log: { a: { '2026-11-02': 1, '2026-11-03': 0 }, ghost: { '2026-11-02': 1 } },
      settings: { dayStartHour: 12 },
    });
    const b = fromBackup(text);
    expect(b.habits[0]).toMatchObject({
      name: 'Yürüyüş',
      color: '#6d5dfc',
      target: 1,
      schedule: { kind: 'weekdays', days: [0, 4] },
    });
    expect(b.log).toEqual({ a: { '2026-11-02': 1 } });
    expect(b.settings.dayStartHour).toBe(0);
  });
});
