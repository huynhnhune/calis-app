## 1. Trial mode

- [x] 1.1 `shared/api/local/` boots PGlite with the shim and migrations, seeds the group, implements `Api`; `api` switches on `VITE_LOCAL_DB`; trial bar; `npm run dev:local`
- [x] 1.2 Production build contains no PGlite (checked by searching the build output)

## 2. End-to-end tests

- [x] 2.1 Playwright config (Chromium, phone viewport, trial-mode web server) and script `npm run e2e`
- [x] 2.2 `app-shell`: Member tabs, Leader tab, Try without a server
- [x] 2.3 Journeys: member day (confirm park, tick, skip with a reason, complete), leader cancels a session and the member sees the reason, challenge join with a before photo and check-in, album photo resized to 1600px
- [x] 2.4 `app-shell` / Narrow phone on every tab; fix what fails

## 3. Integration

- [x] 3.1 CI installs Chromium and runs `npm run e2e`; `npm run check` and `npm run e2e` are green
