# Calorie Tracker (PWA)

An installable phone web app for tracking meals, modelled on Singapore's
Healthy 365 meal log. No AI, no backend, no API keys — everything runs and
stays on your device.

- **Bottom navigation** — Today | Week | ＋ Add | Foods, one tap to anywhere.
- **Lucky the mascot** 🍀 — she greets you on the home screen, reacts to how
  today is going, shows your logging streak and this week's dots, and does a
  happy wiggle with hearts when tapped. The app icon is Lucky too.
- **Four meals** — Breakfast, Lunch, Dinner and Snack, not one flat list.
  (Entries logged under the old six time bands migrate automatically:
  Morning→Breakfast, Midday→Lunch, Evening→Dinner, the rest→Snack.)
- **Common foods** — the Foods tab is the one central place to add, edit or
  delete reusable foods with full per-serving metrics: calories, protein,
  carbs, fat, fibre, sugar and sodium. Selecting a common food while logging
  auto-fills every metric and scales them with the quantity. Star up to 25
  favourites to pin them when logging.
- **Manual entries** — a food that isn't in common foods yet can be added
  with its full metrics, and saved to common foods for next time (or kept as
  a one-off).
- **Editable daily summary** — tap any logged item to edit its name,
  quantity, time slot, date and metrics directly. Editing an entry only
  changes that entry unless you tick "also update this food in common
  foods".
- **Daily targets** — calories, protein goal (defaults to 1.4 g/kg body
  weight), sugar and sodium, computed from your goal + profile
  (Mifflin-St Jeor) and hand-editable.
- **Week view** — weekly/monthly calendar with average calories and protein.
- **Backup** — export/import all your data as one JSON file from Daily
  Limits (gear icon). Do this before deleting/re-adding the home-screen
  app, e.g. to refresh the icon, since iOS may clear its storage.

## How it works

- **Frontend:** Vite + React + TypeScript + React Router, installable as a
  PWA and fully offline-capable.
- **Storage:** `localStorage` on your device — no accounts, no cloud
  database. Data saved by older versions (calories/sugar/sodium only) is
  migrated in place: existing foods and log history keep their values, and
  the new metrics start at 0 until you fill them in on the Foods tab.

## Run locally

```bash
npm install
npm run dev
```

Open the printed URL. No environment variables needed.

## Build

```bash
npm run build     # type-checks then builds to dist/
npm run preview   # serve the production build
```

## Deploy (Vercel or any static host)

Push this folder to a Git repo and import it, or run `npx vercel`. It is a
plain static site — no serverless functions and no environment variables.
(If an earlier deployment has an `ANTHROPIC_API_KEY` env var set, it is no
longer used and can be removed; revoke the key itself if nothing else uses
it.)

## Install on your phone

Open the deployed URL on your phone:

- **iPhone (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* / *Add to Home screen*.

It then launches fullscreen like a native app.

## Notes

- Lucky's artwork lives in `public/lucky.webp`; the app icons in
  `public/icon-lucky-192.png` / `icon-lucky-512.png` are derived from it.

## Roadmap (not in this MVP)

- Multi-device sync / accounts, photo & barcode input.
