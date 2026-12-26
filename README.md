# ست‌یار · Setyar

Persian, right-to-left workout planner and offline-first PWA for three weekly sessions.

**[Open Setyar](https://sadeghpm.github.io/setyar/)**

<p align="center">
  <img src="docs/mobile-plan.png" width="250" alt="Weekly workout plan on mobile" />
  <img src="docs/mobile-log.png" width="250" alt="Workout logging and timer on mobile" />
  <img src="docs/mobile-chat.png" width="250" alt="AI coach chat on mobile" />
</p>

## Features

- **Weekly Planner & Live Timer**: Plan 3 sessions per week, start a workout with an active elapsed timer, log sets, reps and RPE, and store total session duration in history.
- **Load Suggestions**: Calculates next-session weight suggestions locally from your logged sets and effort, or lets you calibrate with a trial set.
- **AI Coach & Chat**: Generate 3-session weekly plans in **مربی هوشمند** or chat directly in **گفت‌وگو** with conversation history, new-chat threads, your profile context, and live tools (current workout, latest completed workouts, exercise progress, stats, and library search).
- **109-Exercise Library**: Search in Persian or English by muscle or equipment, with paired start/finish 3D diagrams and Persian form cues cached offline on demand.
- **Offline Storage & Backup**: Saves everything locally in IndexedDB with JSON export/import backup and optional private Cloudflare D1 sync.

## AI Providers

Configure in **پروفایل → تنظیمات هوش مصنوعی** (or from Coach / Chat):

- **Google AI Studio (Gemini)**: Bring your own API key (kept in memory by default, or optionally stored in `localStorage`).
- **Puter**: Free or account-billed cloud models loaded on demand.
- **On-device AI / Manual JSON**: Browser `LanguageModel` when supported, or copy/paste prompts with any chatbot for plan generation.

## Development

Requires Node 22+:

```sh
npm ci
npm test
npm run build
```

Serve the repository root over `localhost` or HTTPS. Pushing to `main` runs `.github/workflows/pages.yml` to test, build, and deploy public assets to GitHub Pages.

- Exercise data and paired WebP diagrams are built from `scripts/review.tsv` using Python 3 (`scripts/import.py` and `scripts/check_diagrams.py`).
- Optional single-owner sync lives in `backend/worker.js` and `backend/schema.sql` (enable `privateSync` in `app/config.js` only on a private origin behind Cloudflare Access).
- Font: Dastkhat under the SIL Open Font License ([Dastkhat-OFL.txt](Dastkhat-OFL.txt)).
