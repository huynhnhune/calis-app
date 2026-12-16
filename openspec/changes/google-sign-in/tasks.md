## Wave plan

Three devs, two QEs. FBs in the same wave share no file; all three FBs run in wave 1 in parallel, each in its own worktree branched from `change/google-sign-in`.

| Wave | FBs | Why |
|---|---|---|
| 1 | FB-1 (dev-1, qe-1) · FB-2 (dev-2, qe-2) · FB-3 (dev-3, qe-1) | Disjoint files. FB-2 owns `types.ts`, `fakeApi.ts`, `supabaseApi.ts`, `localApi.ts`, `SignIn.tsx`, `App.tsx`, `onboarding.test.tsx`, `app.test.tsx`. FB-3 owns `keptWork.ts`, `useSignOut.ts`, `AssignScreen.tsx`, `assign.test.tsx`, `ProfileScreen.tsx`, `JoinGroup.tsx`, `signOut.test.tsx`. FB-3 uses only `api.signOut`, which exists before and after FB-2, so no sequencing is needed. No FB touches the App/AssignScreen area of the other. |

QE note: the brief assigns qe-1 to FB-3 (functional) although it is a `[ui]` lane; qe-2 takes FB-2 (experience). FB-1 and FB-3 run on qe-1 one after the other if both are ready. FB-2 is larger than 150 lines (12 scenarios) because one FB must own `onboarding.test.tsx` and the `Api` change end to end.

Scenario ownership: "Invalid code shows a Vietnamese message" has a database half (FB-1) and a UI half (FB-2); "Same email does not link accounts" is manual (M7); "Already a member" is the existing `membership.test.ts`.

## Manual preconditions (stakeholder's work, not dev tasks; no value is written into the repo)

- [ ] P0 Create the dev Supabase project first (the stakeholder has an account and no project yet; no group exists on dev or prod). Without it M1–M10 cannot run. Connect it to this repo through `apps/web/.env.local` (never committed).
- [ ] P1 O1 Apply migrations through `20261128002000_leader_handover.sql` (`supabase db push`) after FB-1 is merged.
- [ ] P2 S1–S5 Google Cloud and Supabase Auth settings (design.md, Contract, Manual settings), for dev, later for prod.
- [ ] P3 O2 Retire emails of accounts without a Google identity (a fresh project has none, run it anyway before the first Google sign-in).
- [ ] P4 O3 First leader step, fresh project, no group: `select public.bootstrap_group('Calis Lê Văn Tám', '<Google account id>', 'Phi Le');` (design.md labels this "2a, no group yet"; the coordinator called it "2b"). `hand_over_leader` is built and tested by FB-1 but is not a precondition now; it is needed only if a group with a hand-made leader exists.
- [ ] P5 Real Google sign-in checks M1–M10 on the dev project (trial mode does not cover it). The TL's report lists each result.

## 1. FB-1 · dev-1 · [db] Leader handover and access proofs
- [ ] 1.1 Tests written and seen failing
- [ ] 1.2 Implementation green
- [ ] 1.3 QE passed (qe-1)
- [ ] 1.4 Merged by TL

## 2. FB-2 · dev-2 · [ui] Google sign-in and the gate
- [x] 2.1 Tests written and seen failing
- [x] 2.2 Implementation green
- [x] 2.3 QE passed (qe-2)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-3 · [ui] Sign-out and the unsaved workout
- [ ] 3.1 Tests written and seen failing
- [ ] 3.2 Implementation green
- [ ] 3.3 QE passed (qe-1)
- [ ] 3.4 Merged by TL

## 4. Close
- [ ] 4.1 Integration test passed (qe-1 functional, qe-2 experience): `npm run check`, then `npm run e2e -w @calis/web -- --workers=1`
- [ ] 4.2 Overview, log, UI spec, README (S1–S5, O2–O3 names only) and `infrastructure.md` updated
- [ ] 4.3 Report written and change archived
