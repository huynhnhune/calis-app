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
| `docs/` | | UI spec and the app-building playbook |
| `prototype/`, `demo/`, `scripts/` | | Reviewed prototype, its standalone build, UI audit scripts |

Every scenario in `openspec/` maps to a test whose name is the scenario name.

## Commands

```bash
npm install
npm run check            # OKF check · openspec validate --strict · type check · all tests
npm test -w @calis/db    # database rules and permissions (PGlite, no Docker)
npm test -w @calis/web   # UI component tests
npm run dev -w @calis/web
```

Use Node from `.nvmrc`. Set `OPENSPEC_TELEMETRY=0` to keep OpenSpec usage stats off.

## Connecting to Supabase

1. Create a Supabase project (free plan) and copy `apps/web/.env.example` to `apps/web/.env.local`.
2. Apply `supabase/migrations/` in order (`supabase db push`, or the SQL editor).
3. Sign in once in the app with the leader's email, then in the SQL editor:
   `select public.bootstrap_group('Calis Lê Văn Tám', '<leader auth user id>', 'Phi Le');`
4. The leader creates an invite code in the app (Giao bài) and shares it.
5. Optional: deploy `supabase/functions/send-push` with VAPID keys for notifications.

## Workflow for every change

Decision in `knowledge/` → OpenSpec change with scenarios → failing test → code → `npm run check` green → archive the change.
See `knowledge/decisions/process.md`.
