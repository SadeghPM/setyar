# ست‌یار · Setyar

Persian, right-to-left workout planner and offline PWA for three sessions each week.

[Open Setyar](https://sadeghpm.github.io/setyar/)

## Using it

Save your goals, training experience, gym or home setting, style, time and notes in پروفایل.
Select a week and open مربی هوشمند. The initial routine is a fixed example. Generation is on demand.
Choose a browser model, Google AI Studio, Puter (online, account and possible charges), or copy the generated prompt into a chatbot and paste its JSON response. A browser without local AI can use either of the other methods. No API key goes into this repo.

The planner uses your saved preferences and notes. Body measurements and recent sessions are optional. Inspect the complete prompt before using an online service. Enabling Puter loads third-party code in the app and sends the prompt to Puter and the selected model provider. Avoid sensitive information. The local model may need an initial download. The library includes 109 exercises with Persian form cues and original paired diagrams. Plans contain three sessions. A filtered shortlist can include custom exercise names. Validation checks the data format, exercise IDs, sets and reps. For full body it checks for leg, push and pull movements. When abs are requested every session, each must include a core exercise. Review suitability before exercising.

A valid response is saved to the selected week. It preserves the training days. سوابق → برنامه‌ها lists snapshots of edited, imported, generated and restored programs, independently of completed sessions. Select a week without logs to reuse a saved plan. A separate undo action keeps the last replacement. Weeks with existing exercise records are protected.

## Exercises and suggested loads

Open ویرایش برنامه → کتابخانهٔ حرکات to search by Persian or English name. The coach can return newExercises along with its sessions. Only definitions used by a valid plan are saved. Names are normalized and known aliases reuse the same exercise. An exercise can appear once per generated week, and can be repeated the next week. This is name-based matching, so previously unknown synonyms may still need manual correction.

Setyar calculates load suggestions locally. Bodyweight movements start with zero added load. For an unfamiliar movement, use a comfortable light trial set and record how it felt. The same applies after a gap longer than six weeks. The baseline uses the lowest working weight logged for this exercise at the last session. A difficult session or missed targets suggest a 5% reduction. Advanced users with two recent easy sessions meeting the current targets may see a 2.5% increase. These are editable heuristics. Body mass provides context, height is a machine setup reminder, and neither predicts lifting capacity. Check the equipment and units, round down, and prioritize comfortable technique. Suggested weights never overwrite recorded values.

## Storage

The public Pages build uses IndexedDB on the current browser. No training records are committed to GitHub. Data does not automatically transfer between the private Sites deployment and Pages. Use a personal browser profile. Other scripts on the same origin can access browser storage. Clearing site data removes local records. The storage menu downloads an unencrypted personal backup. Keep it private.
Open once online, check offline readiness and install from the browser menu. The service worker caches only app files.

## Build and publish

Use Node 22+, npm ci, npm test, then npm run build. Serve the root over localhost or HTTPS. Every push to main runs .github/workflows/pages.yml to test, build and deploy only public assets. In Settings → Pages choose GitHub Actions as the publishing source. For local static copies run npm run build to refresh app.js, app.css and sw.js. The project uses relative paths and includes a .nojekyll marker.

## Optional private sync deployment

This is a separate single-owner deployment. Do not enable privateSync on public Pages.
Use a private origin protected by Cloudflare Access with an owner-only allow policy. Configure a separate D1 database using backend/schema.sql and bind it as DB. Deploy backend/worker.js with ASSETS bound to the built static files. Route /api/journal through the worker. Set JOURNAL_SECRET as a Worker secret. Use a trusted reverse proxy **after** owner authentication to inject X-Setyar-Secret, stripping any incoming header of that name. Restrict direct access to the worker. Never embed credentials in the client. Set privateSync in app/config.js to true for that deployment and rebuild. The client queues changes offline, optimistically checks the version, merges unrelated edits and asks before resolving conflicts.

Dastkhat is distributed under the SIL Open Font License. See Dastkhat-OFL.txt.

### Exercise intensity

Coach responses use `[id,sets,reps,targetRpe]` for every movement. The last working set has a target from 6 to the selected ceiling (default 8, maximum 9). Old plans default to 7. Manual imports also accept legacy three-field rows, capped at the selected limit. Optional actual effort is saved separately and shared with the coach only when history is enabled.

### Puter models and exercise guides

Gemma 4 31B uses an explicit free variant. Availability and quotas can change. No automatic switch to a paid model. GPT models can use account credits. The coach supports automatic detection or explicit inclusion/exclusion of abs across all three sessions.

Both the library and workout detail screens show three short Persian steps offline. These are condensed adaptations for 105 matched entries and locally written steps for four variants. Expand متن اصلی انگلیسی to read the full upstream instructions when available. The planner does not receive these instructions.

The collapsed پرسش از هوش مصنوعی section only contacts Google or Puter on explicit submission. Its prompt includes the movement names and current question. Answers and questions are stored by movement ID in the journal and follow the same sync rules as workouts. Earlier AI guides are preserved here too.

### Google AI Studio

Open AI settings from Profile or Coach, select Google AI Studio and enter a personal Gemini API key. Saving the provider also selects it for exercise questions. By default the key stays in memory until reload. After entering it, optionally check «ذخیره کلید در این دستگاه» to save it immediately in plain text in browser localStorage. Unchecking removes the stored copy but keeps this session active. Delete removes both copies. Keys are excluded from journal sync. Other scripts on the same origin can read localStorage. Setyar sends it directly to Google in a request header. Browser scripts and extensions can access browser-side keys, so use a separate restricted key on a trusted device. Never enter it in profile notes or commit it. Requests consume your Google quota and may incur charges.

## Exercise library

Open حرکات for Persian or English search. Combine muscle and equipment filters, then open a result for the start and finish positions and form cue. The editor uses the same search. Each small two-panel WebP is requested when a workout thumbnail comes into view or you open the detail or workout guide. An active service worker caches successful images individually, by content revision, separately from the app shell. Images never viewed require connectivity. Browser storage eviction may clear this cache.

### Source and translation review

105 records use [yuhonas/free-exercise-db](https://github.com/yuhonas/free-exercise-db/tree/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1) exercise JSON under [The Unlicense](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/LICENSE). Upstream identifies its photographs as having separate, unresolved rights. The importer never downloads those photographs. Setyar renders its own paired 3D illustrations using scripts/illustrate.py (poses and equipment), scripts/anatomy.py (body and muscle layers) and scripts/studio.py (renderer). Tap the image to stack the two positions at full width. Coral marks the named primary muscle groups, based on primaryMuscles with local labels for four original exercises and a correction for hip abduction (56). These are approximate illustrations. Use the written steps for grip and movement details.

The first 42 IDs are preserved. Four existing variants have no exact upstream match and keep blank sourceId fields (22 reverse lunge, 37 bent-over rear delt fly, 39 bilateral hanging knee raise, 41 bird dog). Source names remain searchable even when a shorter English display name is supplied.

Review **scripts/review.tsv** in a tab-separated editor. Each row starts with status `review`. Check fa, tip and the three pipe-separated stepsFa entries against the exercise, update the row, and mark it `approved`. Keep IDs stable. Gear uses the codes in app/catalog.js, + means both are needed, / means alternatives. The sourceId is the upstream JSON ID. Do not edit the generated app/exercises.json directly.

### Rebuild

From the repository root with Python 3, NumPy and Pillow with WebP support (import time only), run

```sh
python3 scripts/import.py
python3 scripts/check_diagrams.py
npm ci
npm test
npm run build
```

For offline regeneration pass the pinned dist/exercises.json file as the first argument. The script verifies the source SHA-256 digest and recreates app/exercises.json and exercises/*.webp. Commit both outputs and the review file together. Pages stages the exercises directory without running Python. No new runtime package is needed.

### Planner

Profile equipment choices override the venue defaults. Home and outdoor training default to no equipment. Gym or mixed training defaults to all equipment. Weight-free floor movements are always available. The AI sees up to 36 short ID, name and muscle group entries distributed across groups. It receives no library images or form cues. When equipment is restricted, generated plans must use compatible library movements. The app rejects unavailable equipment and unverified new entries in this mode. If the requested split needs equipment you lack, the model can return an explanation.
