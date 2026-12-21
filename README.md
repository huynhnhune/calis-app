# Calis Lê Văn Tám

Training app for a group of ten friends who do calisthenics at Công viên Lê Văn Tám.
Web PWA first, iOS later; every business rule lives in Supabase Postgres so both clients agree.

## How this repository is organised

| Folder | Method | What it holds |
|---|---|---|
| `knowledge/` | **OKF** (Open Knowledge Format v0.2) | Why things are the way they are: decisions, glossary, product structure |
| `openspec/` | **SDD** with **OpenSpec** | What the system must do: capabilities, requirements, scenarios; changes in flight |
| `supabase/` | **TDD** (database) | Migrations (schema, row-level security, functions) and tests that run on PGlite |
| `packages/domain/` | **TDD** (logic) | Pure TypeScript presentation helpers with unit tests |
| `apps/web/` | **TDD** (UI) | React + Vite PWA; component tests against a fake API |
| `docs/` | | UI spec, the app-building playbook and lessons learned |
| `prototype/`, `demo/`, `scripts/` | | Reviewed prototype, its standalone build, UI audit scripts |

Every scenario in `openspec/` maps to a test whose name is the scenario name.

## Commands

```bash
npm install
npm start                # app in trial mode, no Supabase needed (http://localhost:5173)
npm run dev              # app against Supabase (needs apps/web/.env.local)
npm run check            # OKF check · openspec validate --strict · type check · all tests
npm test -w @calis/db    # database rules and permissions (PGlite, no Docker)
npm test -w @calis/web   # UI component tests
```

Use Node from `.nvmrc`. Set `OPENSPEC_TELEMETRY=0` to keep OpenSpec usage stats off.

## Trial mode and end-to-end tests

`npm run dev:local -w @calis/web` starts the app without Supabase: the real migrations run in the browser (PGlite) with a sample group, and the “Đang xem với tư cách” picker in the header switches member. Data is lost on reload. `npm run e2e -w @calis/web` runs the Playwright journeys and phone-layout checks against it (first time: `npx playwright install chromium`). See `knowledge/decisions/e2e-trial-mode.md`.

## Connecting to Supabase

1. Create a Supabase project (free plan) and copy `apps/web/.env.example` to `apps/web/.env.local`.
2. Apply `supabase/migrations/` in order (`supabase db push`, or the SQL editor).
3. Set up Google sign-in (names only; keep every value in the consoles, never in the repo):
   - S1 Google Cloud, OAuth consent screen: External, scopes `openid`, `email`, `profile`, status In production.
   - S2 Google Cloud, OAuth client ID (Web application): redirect URI is the callback URL shown on Supabase's Google provider page; JavaScript origins are the app's origins.
   - S3 Supabase, Authentication, Providers, Google: enabled with the client ID and secret.
   - S4 Supabase, Providers, Email: disabled ("Allow new users to sign up" stays on).
   - S5 Supabase, URL Configuration: Site URL and Redirect URLs (`<origin>/**`) for the app's origins.
   - O2 Run once, before anyone signs in with Google, on any project that already has email accounts: retire their emails so Google never links to them. Save the output of the first query first. The SQL is in `openspec/changes/archive/2026-12-16-google-sign-in/design.md` (Contract, One-time operations).
4. Sign in once with the leader's Google account (you see `Vào nhóm`), then in the SQL editor, as the project owner:
   `select public.bootstrap_group('Calis Lê Văn Tám', '<leader Google account id>', 'Phi Le');`
   (when a group already exists use `select public.hand_over_leader((select id from public.groups limit 1), '<id>', 'Phi Le');`)
5. The leader creates an invite code in the app (Quản lý → Thành viên) and shares it.

## Push notifications

See `knowledge/decisions/web-push.md` for why it works this way.

1. Generate VAPID keys once: `npx web-push generate-vapid-keys`.
2. Put the public key in `apps/web/.env.local` as `VITE_VAPID_PUBLIC_KEY`.
3. Set the function secrets and deploy:
   `supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:<group contact>`
   then `supabase functions deploy send-push`.
4. In the SQL editor, create the Vault secrets the every-minute schedule reads:
   `select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');`
   `select vault.create_secret('<service role key>', 'service_role_key');`
5. APNs (iOS app) uses the extra secrets `APNS_KEY_P8`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` (see "iOS app").
6. On an iPhone, add the app to the Home Screen first (Share → Add to Home Screen), then turn notifications on in the Profile tab.

## iOS app

The iOS app is a Capacitor shell (`apps/ios`) around the web app; see `knowledge/decisions/ios-shell.md`. Nothing here is deployed by the team; every step needs the maintainer.

Commands (Node from `.nvmrc`; the first `build:sim` fetches Swift packages from GitHub):

```bash
npm run build:ios -w @calis/web   # web build for the shell (needs apps/web/.env.ios.local with the Supabase URL and anon key)
npm run sync -w @calis/ios        # build:ios, then cap sync
npm run open -w @calis/ios        # open Xcode
npm run build:sim -w @calis/ios   # simulator build, no signing
npm run icons -w @calis/ios       # regenerate the app icon and splash from apps/web/public/icon.svg
npm run seed:demo -w @calis/db    # demo group for Apple's review (see O10)
```

Steps in order (names only; no key, secret or password is ever written into the repo):
- M1 (done 2026-12-21 on the dev project): a hand-made Edge Function reaches the APNs sandbox over HTTP/2 and gets `403 MissingProviderToken`.
- O1 enrol in the Apple Developer Program (individual, Account Holder). O2 App ID `vn.calislvt.app` with Push Notifications. O3 APNs key (`.p8`), Key ID, Team ID. O4 the app in App Store Connect.
- O5 apply migration `20261128002100_apns_devices.sql`. O6 Supabase redirect URL `calislvt://auth-callback`. O7 Google consent screen "In production". O8 set `APNS_KEY_P8`, `APNS_KEY_ID`, `APNS_TEAM_ID`, `APNS_BUNDLE_ID` and deploy `send-push`.
- M2 the provider token is accepted by APNs (after O3 and O8).
- O9 a Gmail account for review only. **O10 `npm run seed:demo -w @calis/db` with `DATABASE_URL` and `DEMO_EMAIL`: the reset runs against the database you point it at. It first deletes the demo account's own per-person rows (`day_entries`, `fitness_tests`, `body_metrics`, `skill_progress`, `member_plans`, scoped to its user id), after a guard that refuses an account that shares a group with a non-demo member. It then seeds a new group with the real first names and the group name from the trial data.**
- M3–M9 on a simulator and an iPhone with a Debug build against the dev project.
- O11 `apps/web/.env.ios.local`. O12 `npm run sync -w @calis/ios`, open Xcode, raise the build number, Archive, upload. O13 TestFlight test information. O14 external testing group, submit for review, public link.
- M10–M13 after approval. O15 reminder at day 80. M14. O16 internal testing if Beta App Review rejects.

## Android app

The Android app is a Trusted Web Activity of the live site (see `knowledge/decisions/android-shell.md`). Every step is in `docs/android-play.md` and needs the maintainer.

## Workflow for every change

Decision in `knowledge/` → OpenSpec change with scenarios → failing test → code → `npm run check` green → archive the change.
See `knowledge/decisions/process.md`.
