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
5. On an iPhone, add the app to the Home Screen first (Share → Add to Home Screen), then turn notifications on in the Profile tab.

## Workflow for every change

Decision in `knowledge/` → OpenSpec change with scenarios → failing test → code → `npm run check` green → archive the change.
See `knowledge/decisions/process.md`.
