# Calis Lê Văn Tám

A training app for a group of ten friends who do calisthenics at Công viên Lê Văn Tám. One leader, Phi Le. Web PWA first, iOS later; every business rule lives in Supabase Postgres. See `README.md` and `knowledge/product/overview.md`.

## How we work

- Chat with the stakeholder in Vietnamese. Code, specs and documents are in English. The interface is in Vietnamese; standard metric names stay English.
- **This repo uses the app team on the SDD/OpenSpec backbone.** Run every change through the `/build-feature` skill:
  PO (BR) → SA spec review → stakeholder answers and approves → SA (EA) → TL (FB cards) → dev-1..3 (worktrees) → qe-1..2 → TL merge → integration QE (with a breaker, qe-3, for a new or changed flow) → TL report.
  A typo or a log line can be done directly. A change already in `openspec/changes/` is resumed from where its artifacts stand.
- Nothing is built without an approved scenario. Nothing is designed outside `design.md`. No dev works without an FB card. Every test carries its scenario's name (each test file lists its requirements in a `// spec:` header).
- Business rules live in the database (SQL functions, views, RLS). Clients render data and call RPCs. "Today" is computed in `Asia/Ho_Chi_Minh`.
- **A check, not a reminder** (2026-12-25): a defect that passed its FB's QE is fixed together with the check that should have caught it. Prefer a lint rule or script, then a type or constraint, then a test.
- **Invariants** (2026-12-25): when a change saves, syncs, retries or has two writers of the same state, `design.md` lists what must hold in every order of events as `I<n>`, and each gets a property test titled `I<n>: <the sentence>`. No property-test library is installed: use a seeded loop in Vitest. PGlite has a single connection, so it can test the order of calls but not two transactions at the same moment; list that case as a manual check.
- Open questions stay `draft` decisions in `knowledge/decisions/` until the stakeholder decides. Never guess.
- Rules and lessons: `docs/lessons-learned.md`, `docs/ui-spec.md` and `knowledge/decisions/process.md`.

## Team

| Role | Agent | Model · effort | Owns |
|---|---|---|---|
| PO | app-po | Opus 5.5 · medium | BR: `proposal.md`, `specs/`, product decisions |
| SA | app-sa | Opus 5.5 · medium | Spec review before approval (`spec-review.md`); EA: `design.md`, architecture decisions |
| TL | app-tl | Sonnet 5.5 · medium | FB: `fb/*.md`, `tasks.md`; review and merge; `report.md` |
| dev-1..3 | app-dev | Haiku 5.5 · low | one FB card each, in its own worktree |
| qe-1..3 | app-qe | Haiku 5.5 · low | qe-1 functional, qe-2 experience, qe-3 breaker (integration, for a new or changed flow) |

## Commands

Run `export PATH=/usr/local/bin:$PATH` first: Node lives there and the agent shell lacks it.

```bash
npm ci --prefer-offline --no-audit   # install (each dev worktree runs this once; about 5 s)
npm start                            # trial mode on http://localhost:5173 (PGlite in the browser, seeded group, no Supabase)
npm run check                        # OKF · mutation guard · openspec validate --all --strict · type check · all tests
npm run check:mutations              # fails when a file outside shared/useOnceMutation.ts imports useMutation
npm test -w @calis/db                # database rules and permissions (PGlite, no Docker)
npm test -w @calis/web               # UI component tests (fake API)
npm test -w @calis/domain            # pure presentation helpers
npm run typecheck                    # all workspaces
npm run e2e -w @calis/web -- --workers=1                 # Playwright journeys and layout checks (starts its own servers)
npm run visual:compare -w @calis/web -- --workers=1      # app vs prototype screenshots
npm run icons:sync -w @calis/web     # regenerate the prototype's icons from the app's list
python3 scripts/build_demo.py        # rebuild demo/index.html from the prototype
npm run build -w @calis/chakra-prototype                 # rebuild the Chakra prototype (served on :5183 by Playwright)
npm run build:ios -w @calis/web                       # web build for the iOS shell (needs apps/web/.env.ios.local)
npm run sync -w @calis/ios                           # build:ios and cap sync
npm run build:sim -w @calis/ios                      # simulator build, no signing
npm run seed:demo -w @calis/db                       # demo group for Apple's review (maintainer, against a real database)
```

**Lint on FB cards:** the repo has no linter. A UI card (`apps/web/src`) uses `npm run check:mutations` as its Lint command (a script added for an escaped defect on 2026-12-31; it runs in under a second); other cards say `Lint: none (no linter)`. The type check covers all workspaces in a few seconds and runs at every FB. A script added for an escaped defect goes in `scripts/` and joins `npm run check`; from then on it is the card's Lint command. Every write in the web app goes through `useOnceMutation`, never `useMutation`.

**Breaker (qe-3):** trial mode on a free port, `npm run dev:local -w @calis/web -- --port <port> --strictPort`, in a fresh browser context. Never `npm run dev`: it talks to real Supabase.

`npm run dev` runs against real Supabase and needs `apps/web/.env.local`; agents use trial mode.

## Git

- Main line: `main` on GitHub (`origin/main`). Branch every change from `main`; `feature/leader-photos-push-e2e` is fully merged (PR #3, 2026-12-14).
- One branch per change, `change/<name>`; one per FB, `fb/<name>/FB-<n>`, in each dev's own worktree (`.claude/worktrees/`, already git-ignored). Agent worktrees start from `origin/main`, so devs branch from `change/<name>` explicitly. Only committed files reach them, so `CLAUDE.md` itself must be committed.
- PR mode: local. The TL reviews and merges FB branches into the change branch after QE passes.
- Ask the stakeholder before merging into `main` or the feature branch, and before any push, tag, version bump (`package.json` of the repo and `apps/web`), deploy or demo publish.
- Pushing `main` deploys the web: Cloudflare Pages builds calis-lvt.pages.dev from `main` on its own (no workflow in the repo). Apply pending migrations to `calis-prod` (`supabase db push --remote=ofhttmwfnhuoyytzirlq`, after `--dry-run`) before pushing a change that needs them; `calis-dev` (`wqaoorkqclkoeteweyqa`) is the linked dev project.

## Folders

| Lane | Folders |
|---|---|
| `[db]` | `supabase/migrations/` (always a new migration), `supabase/tests/`, `supabase/functions/`, `supabase/seed.sql` |
| `[ui]` | `apps/web/src/` (features by capability, `shared/`), `packages/domain/` |
| `[proto]` | `prototype/index.html`, `prototype/chakra/`, `demo/` |
| `[e2e]` | `apps/web/e2e/` |
| `[ios]` | `apps/ios/` (Capacitor project, native glue, icons script) |
| docs (TL at close) | `knowledge/`, `docs/`, `README.md`, `CLAUDE.md` |

## Prototype

`prototype/index.html` is still the design reference: no retirement point has been decided yet (open question). Until one is, every UI or trial-data change gets a `[proto]` FB (change `ios-app-testflight` cut none: no web or trial-data change was in scope, and its design.md says the same):
1. Make the same change in `prototype/index.html`. Bump the seed `ver` when sample data changes.
2. `python3 scripts/build_demo.py` and `npm run build -w @calis/chakra-prototype`.
3. Restart a :5183 preview that was started by hand (it does not pick up new hashed assets).
4. `npm run visual:compare -w @calis/web -- --workers=1`.

Compare the app against the Chakra build or `demo/index.html`, never the raw prototype: it has no viewport tag, so its screenshots are at desktop width. The remaining 1–12% pixel differences are seed data. Spec and database rules win over prototype looks.

## Definition of done (the TL's report shows each box)

- [ ] BR approved; every scenario has a test with its exact name (test commit before feat commit)
- [ ] Every FB passed QE and was merged by the TL
- [ ] Each invariant in `design.md` has a property test; each escaped defect came with the check that should have caught it
- [ ] Integration: `npm run check` green; e2e green; touched screens checked at 320–1280px in light and dark, screenshots opened
- [ ] Prototype updated, demo and Chakra build rebuilt, visual parity run
- [ ] `knowledge/product/overview.md` (with "Last updated") and `knowledge/log.md` updated; `docs/ui-spec.md` if a UI rule changed
- [ ] `report.md` written; change archived
- [ ] Merge, version and tag: asked

## Known failing tests

None. Measured 2026-12-31 20:51 to 20:54 on `change/single-tap-save` at d2c0499 (quiet machine; `npm run check` exit 0):
- Knowledge: 45 files, 0 problems. Mutation guard: ok. OpenSpec: 16/16. Type check: green.
- Web: 448/448 in 52 files. Domain: 22/22. Database: 289/289 in 23 files.
- Playwright: 69/69 with 3 workers in 1.3 min, visual comparison included (same 1–12% band as before).
- On 2026-12-29 at 15:48 under load 36 to 47 (machine shared with another project) 13 web tests failed in 8 files and `androidIcons.test.ts` timed out on main too; all passed on the quiet rerun, so a failure under load is environmental. On 2026-12-21 `visual:compare` timed out on this Mac as well.

Earlier (2026-12-21) under heavy load, database tests timed out (see Environment quirks); that is not a failure. A failure listed here is not blamed on a new FB; any other failure is.

## Environment quirks

- Node is in `/usr/local/bin`, which the agent shell does not have on its PATH.
- A dev agent's worktree stays locked while its agent runs: `git worktree remove` refuses (it asks for `-f -f`). End the agent, `git worktree unlock <path>`, then remove it (2026-12-29). Do not remove a worktree from inside its own directory.
- **Database tests time out under load.** Every test builds a fresh PGlite and runs all migrations (`beforeEach` → `setupGroup` → `TestDb.create`); the hook limit is 60 s, the test limit 30 s. With load around 70 on 10 cores (2026-12-13), the full `npm run check` showed 9 timeouts (`HookTimeoutError`/`TestTimeoutError`), all on the first test of a file; run alone, 88/89 passed.
  - A timeout is not a verdict: rerun that file alone (`npm test -w @calis/db -- tests/<file>.test.ts`).
  - Only an assertion error, or a timeout that repeats when the machine is quiet, is a FAIL.
  - FB cards run only their own test files.
- Parallel Playwright runs time out when the Mac is busy (VS Code's Playwright extension runs its own test server); `--workers=1` passes in about 30 s.
- Start dev servers in the background and stop them by task. `pkill -f vite` also kills other vite servers, such as the :5183 Chakra preview.
- CSS for a select: `apps/web/src/shared/ui/Select.tsx` wraps it as `label.field > div.chakra-native-select__root > select`, so a rule like `.field > select` matches nothing. Use a descendant selector (`label.field select`) and check `getComputedStyle` in the browser before cutting a CSS-only card.
- The first `npm run build:sim -w @calis/ios` resolves Swift packages from GitHub, and `npm run sync -w @calis/ios` needs a throwaway `apps/web/.env.ios.local` (dummy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; it is git-ignored).
- Under load (about 40) database and web test files time out and some tests fail once (for example web profile "a daily trainer sees their streak", `assign.test.tsx` "Looking at a day"); rerun the file alone on a quiet machine.
- `npm ci` warns that esbuild and fsevents install scripts are not allowed; the tests still pass, so ignore it.
