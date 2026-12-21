# FB-5 · Demo group for Apple's review, and the trial guard
Dev: dev-1 · QE: qe-1 · Wave: 2 · Lane: [db] (plus one `[e2e]` test) · Tasks: 5.1, 5.2, 5.3, 5.4 · Depends on: FB-1

## Goal
Let the trial seed run against another database through a maintainer script that builds a demo group for the Apple reviewer, and prove the demo account sees only that group while trial mode is unchanged.

## Scenarios (test names, exact)
- `Demo account sees only the demo group` (specs/ios-app/spec.md) · new — `supabase/tests/ios-app.test.ts`
- `Real member sees nothing of the demo group` (specs/ios-app/spec.md) · new — `supabase/tests/ios-app.test.ts`
- `Hidden body metrics stay hidden on iOS` (specs/ios-app/spec.md) · already holds (the old code passes it, so its test may be green before the feat) — `supabase/tests/ios-app.test.ts`
- `Trial mode unchanged on the web` (specs/ios-app/spec.md) · already holds — `apps/web/e2e/app-shell.spec.ts`
- Support tests (no scenario name): `resetDemoGroup` twice moves the demo account to a fresh group and leaves the real group untouched, and after the second run the demo account has the same number of `day_entries`, `fitness_tests`, `body_metrics` and `skill_progress` rows as after the first (no duplicates, no key error); `resetDemoGroup` refuses (`the demo account is in a real group; nothing was changed`) when the demo account is a member of the `setupGroup` group; `resetDemoGroup` throws `demo account not found: sign in once with it first` when the email is unknown.

## Contract (copied from design.md)
- **new** `apps/web/src/shared/api/local/localDbTypes.ts`:
  - `export type Row = Record<string, unknown>;`
  - `export interface Tx { query<T = Row>(sql: string, params?: unknown[]): Promise<{ rows: T[]; fields: Array<{ name: string }> }> }`. `fields` is the column list, as PGlite returns it; `localApi.ts` `rpc()` reads `r.fields` to unwrap scalar results, so it compiles unchanged
  - `export interface LocalDb` (moved verbatim from `localDb.ts`).
  `localDb.ts` deletes its own `Tx`, `Row` and `LocalDb` and adds `export type { LocalDb, Row, Tx } from './localDbTypes';`. `seed.ts` imports its types from `./localDbTypes`.
- `seed.ts`: `export async function seed(db: LocalDb, opts: { leader?: string; email?: (n: number) => string } = {})`:
  - Phi Le: `opts.leader ?? await account('phi@trial.local')`.
  - The member at position `k` (1–9): `account(opts.email ? opts.email(k) : \`m${k}@trial.local\`)`.
  - Nothing else changes. Trial mode: `seed(db)` without options gives the same group.
- **new** `supabase/scripts/demo-group.ts`: `export async function resetDemoGroup(db: LocalDb, demoEmail: string, stamp: string): Promise<{ groupId: string; leaderId: string }>`.
  1. `select id from auth.users where lower(email) = lower($1)`. No row → throw `demo account not found: sign in once with it first`.
  2. If it has a membership, count the other members of that group whose `auth.users.email not like '%@demo.calis.invalid'`. More than 0 → throw `the demo account is in a real group; nothing was changed`. Otherwise `delete from public.memberships where user_id = $1`.
  3. Always (first run included, after the guard in step 2), delete the demo account's per-person rows, each scoped to `user_id = $1` (the demo id) only: `delete from public.day_entries where user_id = $1`, then the same for `public.fitness_tests`, `public.body_metrics`, `public.skill_progress` and `public.member_plans`. Rows tied to the old group's own objects stay (`rsvps`, `checkins`, `reactions`, `comments`, `challenge_members`, `challenge_entries`, `feed_events.actor`, `invites`, `assignments`, `challenges`, `push_subscriptions`, `notification_queue`). Reason: the demo account keeps its user id, so `day_entries (user_id, day)` and `skill_progress (user_id, skill)` would collide on the second run.
  4. `await seed(db, { leader: id, email: (n) => \`demo-${stamp}-${n}@demo.calis.invalid\` })`. Return the new `group_id` and the id.
  Import paths carry `.ts`: `../../apps/web/src/shared/api/local/seed.ts`, plus a type-only import of `localDbTypes.ts`.
- **new** `supabase/scripts/seed-demo.ts`: requires env `DATABASE_URL` (Supabase → Connect → Session pooler, port 5432) and `DEMO_EMAIL`, else exits 1 with `Set DATABASE_URL and DEMO_EMAIL`.
  - `const sql = postgres(DATABASE_URL, { max: 1, prepare: false, types: { keep: { to: 25, from: [1082, 1083, 1114, 1184], serialize: (x: string) => x, parse: (x: string) => x }, num: { to: 1700, from: [1700], serialize: String, parse: Number } } })`, as PGlite parses in `localDb.ts`.
  - `admin(q, p = [])` → `sql.begin((tx) => tx.unsafe(q, p))`.
  - `as(uid, fn)` → `sql.begin(async (tx) => { await tx.unsafe(\`select set_config('request.jwt.claim.sub', $1, true)\`, [uid]); await tx.unsafe('set local role authenticated'); return fn({ query: async (q, p = []) => { const r = await tx.unsafe(q, p); return { rows: [...r], fields: (r.columns ?? []).map((c) => ({ name: c.name })) }; } }); })`.
  - Then `resetDemoGroup(db, DEMO_EMAIL, <UTC yyyymmddHHMMss>)`. Print `Demo group <id> is ready for <email>` and `sql.end()`.
  (`npm run seed:demo -w @calis/db` and the `postgres` dependency already exist from FB-1. This FB never runs the script against a real database.)
- `supabase/tsconfig.json`: `"include": ["tests/**/*.ts", "scripts/**/*.ts"]`, `compilerOptions.allowImportingTsExtensions: true`.
- `supabase/tests/harness.ts`, `TestDb`: add
  ```ts
  /** Runs fn in one transaction as a signed-in user (row-level security on), like LocalDb.as. */
  async asTx<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T>   // Tx imported (type-only) from apps/web/src/shared/api/local/localDbTypes.ts; PGlite's transaction satisfies it
  ```
  The body is `localDb.ts` `as()` over `this.pg.transaction`, preceded by `await this.pg.exec('reset role;')`.

## Files
Create: `apps/web/src/shared/api/local/localDbTypes.ts`, `supabase/scripts/demo-group.ts`, `supabase/scripts/seed-demo.ts`, `supabase/tests/ios-app.test.ts`
Edit: `apps/web/src/shared/api/local/localDb.ts`, `apps/web/src/shared/api/local/seed.ts`, `supabase/tsconfig.json`, `supabase/tests/harness.ts`, `apps/web/e2e/app-shell.spec.ts` (one new test)
Touch nothing else.

## Pattern to follow
- `supabase/tests/community-profile.test.ts`: `setupGroup` use, how a test signs in as a member and reads views/RPCs (`feed_events`, `day_roster`, `body_summary`).
- `apps/web/src/shared/api/local/localDb.ts` `as()`: the transaction body that `asTx` repeats.
- `apps/web/e2e/app-shell.spec.ts` test `Try without a server`: copy for the new e2e test.

## Test setup
- `supabase/tests/ios-app.test.ts`, header `// spec: ios-app (Apple's review uses a separate demo group, Same group data and rules on the iOS app) — change ios-app-testflight`.
  - LocalDb adapter: `{ admin: (s, p) => g.db.admin(s, p), as: (u, fn) => g.db.asTx(u, fn) }` where `g` is what `setupGroup` returns.
  - `Demo account sees only the demo group`: `setupGroup`; real member Leo records a test (a feed event). Create user `demo@example.com` (as the other tests create auth users), call `resetDemoGroup(adapter, 'demo@example.com', 's1')`. As the demo account: `day_roster(app_today())` user ids are all demo group members and include the demo account; `feed_events`, `challenges`, `profiles` and `memberships` rows of the real group → 0.
  - `Real member sees nothing of the demo group`: as Leo, the same reads return no row whose `user_id`/`actor`/`group_id` belongs to the demo group.
  - `Hidden body metrics stay hidden on iOS`: Becky sets `privacy = 'private'`, records waist twice; as Leo `body_summary(becky)` → 0 rows.
- e2e: add a test to `app-shell.spec.ts` named `Trial mode unchanged on the web`: as `Try without a server`: Lịch of the sample group shows; the member picker switches to `Đông`. Add a header line to the file naming the requirement and the test, as `assign.test.tsx` does for change `google-sign-in`.

## Steps
1. Write the tests named as the scenarios (DB tests need `asTx`, `resetDemoGroup` and the seed options, so add the `asTx` stub first only if the file would not compile; the tests must fail on behaviour, not on a typo); run them and see them fail. Commit: `test(FB-5): demo group and trial guard tests`
2. Implement; run until green; run the type check and the e2e. Commit: `feat(FB-5): demo group seed script and trial guard`

## Commands
Test: `npm test -w @calis/db -- tests/ios-app.test.ts` · Type check: `npm run typecheck`
E2E: `npm run e2e -w @calis/web -- --workers=1 e2e/app-shell.spec.ts`
Also once (trial seed unchanged): `npm test -w @calis/web -- src/shared/api`

## Acceptance (QE checks each line)
- [ ] `npm test -w @calis/db -- tests/ios-app.test.ts` is green; the three scenario names and support tests are present; header present.
- [ ] `npm run e2e -w @calis/web -- --workers=1 e2e/app-shell.spec.ts` is green; `Trial mode unchanged on the web` exists with that exact name.
- [ ] `localDb.ts` no longer declares `Tx`, `Row` or `LocalDb` and re-exports them from `localDbTypes.ts`; `grep -rn "from './localDb'" apps/web/src` imports still compile (type check green).
- [ ] `seed(db)` without options produces the same group: `npm test -w @calis/web -- src/shared/api` has no new failure.
- [ ] `grep -n "demo.calis.invalid" supabase/scripts/demo-group.ts` shows the fake-email pattern used for the nine members only.
- [ ] `node supabase/scripts/seed-demo.ts` with no env exits 1 and prints `Set DATABASE_URL and DEMO_EMAIL` (run it with `env -u DATABASE_URL -u DEMO_EMAIL`).
- [ ] No connection string, key or real email is in the diff (`git diff | grep -iE "postgres://|supabase.co"` prints nothing).
- [ ] `npm run typecheck` is green with `apps/web/src/shared/api/local/localApi.ts` unchanged (it is not in the diff).
- [ ] `git diff --stat` lists only files under Files.

## Rules that apply
- Business rules live in the database; the script only reuses the real RPCs through the seed.
- Trial data must not change for web users (no `[proto]` FB exists for this change).
- Manual checks: M13 (reviewer sign-in on a clean simulator) and O10 (running `seed:demo` against production) are stakeholder-gated; do not run the script against any real database.
