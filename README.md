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
- **AI Coach & Chat**: Open **مربی هوشمند** or **گفت‌وگو** for tool-assisted planning and workout analysis. Review the three sessions, request revisions, then approve or dismiss the preview. Chat edits also require approval and affect only the proposed week. Pending online proposals remain in chat history.
- **109-Exercise Library**: Search in Persian or English by muscle or equipment, view start/finish 3D diagrams and Persian form cues offline, or swap exercises mid-workout.
- **Local Storage & Backup**: Stores data offline in IndexedDB with JSON backup export/import, plan history management, and optional private Cloudflare D1 sync.

## AI Providers

Set up in **پروفایل → تنظیمات هوش مصنوعی**:

- **Google AI Studio (Gemini)**: Bring your own API key (kept in memory by default, or saved in `localStorage` if you choose).
- **Puter**: Cloud models loaded on demand via your Puter account.
- **Manual JSON**: Copy a planning prompt and paste a response for validation and preview. Live chat and exercise questions require Google or Puter. Choose a provider in Profile before sending data.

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
