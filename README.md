# ست‌یار · Setyar

Persian, right-to-left workout planner and offline PWA for three sessions each week.

[Open Setyar](https://sadeghpm.github.io/setyar/)

## Using it

Save your goals, training experience, gym or home setting, style, time and notes in پروفایل.
Select a week and open مربی هوشمند. The initial routine is a fixed example. Generation is on demand.
Choose a browser model, Puter (online, account and possible charges), or copy the generated prompt into a chatbot and paste its JSON response. A browser without local AI can use either of the other methods. No API key goes into this repo.

The planner uses your saved preferences and notes. Body measurements and recent sessions are optional. Inspect the complete prompt before using an online service. Enabling Puter loads third-party code in the app and sends the prompt to Puter and OpenAI. Avoid sensitive information. The local model may need an initial download. Generated routines use 15 illustrated exercises and are limited to three sessions. Validation checks structure and numeric bounds only. Review suitability before exercising.

A valid response is saved to the selected week. It preserves the training days and keeps one previous plan for undo. Weeks with existing exercise records are protected.

## Storage

The public Pages build uses IndexedDB on the current browser. No training records are committed to GitHub. Data does not automatically transfer between the private Sites deployment and Pages. Use a personal browser profile. Other scripts on the same origin can access browser storage. Clearing site data removes local records. The storage menu downloads an unencrypted personal backup. Keep it private.
Open once online, check offline readiness and install from the browser menu. The service worker caches only app files.

## Build and publish

Use Node 22+, npm ci, npm test, then npm run build. Serve the root over localhost or HTTPS. Commit the regenerated app.js, app.css and sw.js alongside source changes. In GitHub Pages settings select Deploy from a branch, main, / (root). The project uses relative paths and includes a .nojekyll marker.

## Optional private sync deployment

This is a separate single-owner deployment. Do not enable privateSync on public Pages.
Use a private origin protected by Cloudflare Access with an owner-only allow policy. Configure a separate D1 database using backend/schema.sql and bind it as DB. Deploy backend/worker.js with ASSETS bound to the built static files. Route /api/journal through the worker. Set JOURNAL_SECRET as a Worker secret. Use a trusted reverse proxy **after** owner authentication to inject X-Setyar-Secret, stripping any incoming header of that name. Restrict direct access to the worker. Never embed credentials in the client. Set privateSync in app/config.js to true for that deployment and rebuild. The client queues changes offline, optimistically checks the version, merges unrelated edits and asks before resolving conflicts.

Dastkhat is distributed under the SIL Open Font License. See Dastkhat-OFL.txt.
