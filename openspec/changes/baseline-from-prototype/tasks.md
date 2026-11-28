## 1. Tooling

- [x] 1.1 Create npm workspaces (`supabase`, `packages/domain`, `apps/web`), TypeScript base config and `.gitignore`; verify with `npm install` and `npm run typecheck`
- [x] 1.2 Build the PGlite test harness with the Supabase auth shim; verify with a smoke test that row-level security hides another user's rows
- [x] 1.3 Add `npm run check` (knowledge check, `openspec validate --all --strict`, type check, tests) and a GitHub Actions workflow that runs it

## 2. Membership

- [x] 2.1 Write failing tests for every `membership` scenario; see them fail
- [x] 2.2 Migration: groups, profiles, memberships, invites, `create_invite`, `join_group`, `set_level`, group visibility policies; tests pass

## 3. Park sessions

- [x] 3.1 Failing tests for every `park-sessions` scenario
- [x] 3.2 Migration: schedule, sessions, answers, check-ins, generation, extra sessions, cancellation; tests pass

## 4. Training calendar

- [x] 4.1 Failing tests for every `training-calendar` scenario
- [x] 4.2 Migration: level and member plans, day confirmation, roster, streak, weekly count; tests pass
- [x] 4.3 Domain package: week strip and plan label helpers with unit tests

## 5. Workout library and assignment

- [x] 5.1 Failing tests for every `workout-library` and `workout-assignment` scenario
- [x] 5.2 Migrations: exercises seed, combos, lessons, assignments, recipients, planning view; tests pass

## 6. Daily log

- [x] 6.1 Failing tests for every `daily-log` scenario
- [x] 6.2 Migration: tick, skip, complete, snapshot history, leader skip view; tests pass

## 7. Community, challenges, profile, notifications

- [x] 7.1 Failing tests for `community`, `challenges`, `profile`, `notifications` scenarios
- [x] 7.2 Migrations: photos, feed triggers, reactions, comments, pokes; challenges and commitment progress; tests, body metrics privacy, skills, strength score, attendance; reminder queue; tests pass

## 8. Web app

- [x] 8.1 App shell, design tokens from `docs/ui-spec.md`, Supabase client, sign-in and join-with-code screens; component tests pass
- [x] 8.2 Calendar tab: week strip, day card, confirmation, workout card (tick, skip, complete), group summary; component tests pass
- [x] 8.3 Park sessions, group (feed, challenges), profile, leader assignment and invite screens; component tests pass
- [ ] 8.4 Leader screens: lesson and combo editor, member profile view, schedule settings and extra sessions, level and training-day overrides; component tests pass
- [ ] 8.5 Photos with Storage upload: album, session photos, commitment challenge join with a before photo, daily check-in, after photo, challenge creation; component tests pass
- [ ] 8.6 Push subscription in the app (VAPID) and deployment of `send-push`; verified on a phone

## 9. Integration

- [x] 9.1 `npm run check` is green; `openspec validate --all --strict` passes
- [ ] 9.2 Playwright flows against the dev Supabase project: join with a code, confirm park, tick, skip, complete; leader assigns several days

## Workflow follow-up

- Archive this change so `openspec/specs/` becomes the baseline.
- Apply the migrations to the dev Supabase project and run the web app against it.
