# Alışkanlık — Habit Tracker

[![CI](https://github.com/yusuftopal-eng/habit-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/yusuftopal-eng/habit-tracker/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-6d5dfc)](https://yusuftopal-eng.github.io/habit-tracker/)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![License](https://img.shields.io/badge/license-MIT-green)

An offline-first habit tracker for iOS, Android and the web, built with **Expo**, **React Native** and **TypeScript**.
Daily, specific-weekday and "N times a week" habits, counters ("8 glasses of water"), streaks that understand
schedules, a GitHub-style calendar per habit, and JSON backup — all stored on the device, no account.

**[Try the web version →](https://yusuftopal-eng.github.io/habit-tracker/)** (tap *Örnek verilerle dene* to load sample data)

![Today, statistics and editor in light mode](docs/screenshots/showcase-light.png)
![The same screens in dark mode](docs/screenshots/showcase-dark.png)

## Features

- **Today**: the habits due today with a progress ring; tap the circle to check off (or count up toward a daily target),
  tap the row to edit. Done habits sink to the bottom. A 7-day strip on each row shows the recent week at a glance.
- **Three kinds of schedule**: every day, specific weekdays (Mon/Wed/Fri gym), or *N times a week* on any days (run twice a week).
- **Daily targets**: 8 glasses of water is done at 8, not at 1.
- **Statistics**: current and best streak, completion rate over 30 days, a 17-week calendar heatmap per habit, and the
  share of habits done on each of the last 14 days.
- **Night-owl mode**: choose when the day ends (midnight to 05:00), so checking off at 01:30 counts for the day you are still living in.
- **Archive** a habit to hide it without losing its history; reorder; delete.
- **Backup**: export everything as JSON (share sheet on mobile, download on the web) and restore by pasting it back.
- Turkish UI, light and dark mode, accessible labels and states on every control (screen readers hear "Kitap, yapıldı").

## The interesting part: streaks

"How many days in a row" sounds trivial until schedules are involved. The rules, all in
[`src/domain/habits.ts`](src/domain/habits.ts) and covered by tests:

| Situation | Behaviour |
|---|---|
| It is 9 am and today's habit is not done yet | The streak still shows yesterday's count; today only breaks it once today is over. |
| Mon/Wed/Fri habit, today is Tuesday | Unscheduled days neither extend nor break the streak. |
| Water, target 8, you drank 7 | Not done — streaks and rates use the daily target. |
| *3 times a week* habit | Streak is counted in **weeks** that met the target; the current week is "in progress" until it ends. |
| Habit created on a Saturday with *3 times a week* | The first week only asks for what is still possible (2 days). |
| Completion rate in the morning | Today is ignored until it is done, so the rate does not drop every morning. |

## Engineering notes

| Decision | Why |
|---|---|
| Days as `YYYY-MM-DD` strings, arithmetic in UTC | A check-in belongs to a calendar day, not a moment; UTC arithmetic means daylight-saving changes can never skip or repeat a day. |
| Pure domain layer (`src/domain`) | Streaks, schedules, stats and backup parsing are plain functions with no React or storage, which makes them easy to test exhaustively. |
| Zustand + AsyncStorage | Small global store persisted on device (localStorage on the web); one selector per component keeps re-renders cheap. |
| Backup validated before applying | `fromBackup` checks every field (dates, schedules, duplicate ids, counts) and throws a Turkish message **before** anything is replaced, so a bad file cannot half-import. |
| Deterministic demo data | A seeded random generator makes the sample data, and therefore the screenshots, identical every time. |
| `app.config.js` base URL | The same code serves from `/` locally and from `/habit-tracker/` on GitHub Pages; `404.html` handles deep links. |

## Run it

```bash
npm install
npm run web          # or: npm run android / npm run ios with Expo Go
npm run check        # lint + typecheck + tests
```

Native builds: `eas.json` contains development, preview (APK) and production profiles for `eas build`.

## Tests

`npm test` — 40 tests with Jest and React Native Testing Library (~89 % statement coverage, 100 % of domain
functions): date arithmetic across months, leap years and DST, every streak rule above, completion rates, backup
validation (8 kinds of broken file), store actions, and screen tests that create a habit through the form and check
one off on the Today screen.

## Project layout

```
src/
  domain/       types, dates, habits (schedules, streaks, stats), backup, demo data — no React
  store/        Zustand store persisted with AsyncStorage
  app/          expo-router screens: (tabs)/index (Today), stats, settings; habit/[id] editor
  components/   habit row, progress ring, heatmap, UI kit
  hooks/        theme, current habit day (updates at the day roll-over)
```

## Not included

No reminders/notifications and no cloud sync. Both are deliberate scope cuts: notifications behave very differently
on each platform and do not exist on the web build, and sync needs a backend and accounts. The JSON backup is the
way to move data between devices.

## Türkçe özet

Expo / React Native ile yazılmış, iOS, Android ve web'de çalışan, verileri cihazda tutan bir alışkanlık takip
uygulaması. Her gün, belirli günler ve "haftada X kez" programları; "günde 8 bardak su" gibi sayaçlı hedefler;
programı dikkate alan seri (streak) hesabı (sabah henüz yapılmamış alışkanlık seriyi bozmaz, programda olmayan gün
seriyi kesmez, haftalık hedeflerde seri hafta olarak sayılır); alışkanlık başına GitHub tarzı takvim ısı haritası;
gece kuşları için günün bitiş saati ayarı; arşiv ve JSON yedekleme. Alan mantığı React'ten bağımsız saf fonksiyonlar
olarak yazıldı ve 40 testle doğrulanıyor. Web sürümü GitHub Pages'te canlı.

## License

MIT
