# ست‌یار · Setyar

Persian (RTL), offline-first workout planner and tracker PWA.

**[Open Setyar](https://sadeghpm.github.io/setyar/)**

<p align="center">
  <img src="docs/mobile-plan.png" width="250" alt="Weekly workout plan on mobile" />
  <img src="docs/mobile-log.png" width="250" alt="Workout logging and timer on mobile" />
  <img src="docs/mobile-chat.png" width="250" alt="AI coach chat on mobile" />
</p>

## Features

- **Workout Planner & Live Logging**: Plan 3 weekly sessions, run a live workout timer, check off working or warmup sets one by one, see your previous session weights inline, and auto-start a rest timer with sound and vibration alerts.
- **Load Suggestions & Plate Calculator**: Calculates next-session weights locally from your working sets, RPE effort, and experience level, supports trial-set calibration, and shows barbell plates per side.
- **Progress & Muscle Balance**: View personal records (max weight, estimated 1RM, volume), progress charts, and weekly muscle-group set volume with push/pull/leg balance notes.
- **AI Coach & Chat**: Build 3-session plans in **مربی هوشمند** using your profile (goals, gender, level, style, equipment) or chat in **گفت‌وگو** with live tool progress, stop control, conversation history, and tools to read stats and edit your plan.
- **109-Exercise Library**: Search in Persian or English by muscle or equipment, view start/finish 3D diagrams and Persian form cues offline, or swap exercises mid-workout.
- **Local Storage & Backup**: Stores data offline in IndexedDB with JSON backup export/import, plan history management, and optional private Cloudflare D1 sync.

## AI Providers

Set up in **پروفایل → تنظیمات هوش مصنوعی**:

- **Google AI Studio (Gemini)**: Bring your own API key (kept in memory by default, or saved in `localStorage` if you choose).
- **Puter**: Cloud models loaded on demand via your Puter account.
- **On-device AI / Manual JSON**: Uses browser `LanguageModel` when supported, or lets you copy/paste JSON prompts with any chatbot.

## Development

Requires Node 22+:

```sh
npm ci
npm test
npm run build
```

Serve the repository root over `localhost` or HTTPS. Pushing to `main` runs `.github/workflows/pages.yml` to test, build, and deploy to GitHub Pages.

- Exercise data and WebP diagrams are built from `scripts/review.tsv` with Python 3 (`scripts/import.py` and `scripts/check_diagrams.py`).
- Optional single-owner sync lives in `backend/worker.js` and `backend/schema.sql` (enable `privateSync` in `app/config.js` only behind Cloudflare Access).

## License

- Source code is licensed under the **GNU General Public License v3.0** ([LICENSE](LICENSE)).
- Font: Dastkhat under the SIL Open Font License ([Dastkhat-OFL.txt](Dastkhat-OFL.txt)).
