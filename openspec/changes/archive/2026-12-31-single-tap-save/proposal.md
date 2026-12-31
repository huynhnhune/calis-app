## Why

Change `single-photo-post` fixed a double tap on `Đăng ảnh` that posted two photos. Its report listed about 15 other buttons with the same gap, and a grep shows 54 write sites under `apps/web/src` that start a request with `useMutation`. Each button is locked only by `isPending`, which reaches the button one render after the first tap, so two taps before that render start two requests: two check-ins, two copies of a lesson, two challenges, two comments. The stakeholder (2026-12-31): "có, sửa hết các nút đó rồi deploy lên web" (yes, fix all those buttons, then deploy to the web). That approves the fix and, after a green suite, the merge into `main` and the push.

## What Changes

- One shared hook, `useOnceMutation`, replaces `useMutation` at every write site. A second tap while the first request is in flight, or before the screen has shown its result, sends nothing more.
- A different choice is still sent: ticking another exercise, reacting to another post, poking another member, answering `Tham gia` then `Không`, choosing another level or privacy value, and going back to an earlier choice (tick, untick, tick again). Only an immediate repeat of the last choice is dropped. Nothing is lost compared with today.
- After a success or a failure the next tap works.
- A check script joins `npm run check` and fails when any file outside the hook imports `useMutation` from `@tanstack/react-query`, so a new button cannot bring the gap back.
- No wording, layout, database or API change.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `app-shell`: new requirement "A button that writes sends one request per tap".

## Impact

- Web: the 54 sites listed in `design.md` (features `assignments`, `calendar`, `community`, `onboarding`, `park-sessions`, `profile`, and `shared/PhotoParts.tsx`, `shared/useSignOut.ts`), one new file `shared/useOnceMutation.ts`.
- Tooling: `scripts/check_mutation_guard.mjs` and one line in the root `package.json`.
- No database, no migration, no iOS build (the iPhone app gets the fix in its next build).
- Prototype: no change (see `design.md` D6).

## Out of scope

- Buttons that start no request (local state only) and file pickers that start a request on change are covered only where they use `useMutation`.
- Server-side deduplication (the database already refuses some second calls, such as a second check-in on the same day).
- Any change to what a button says or looks like.

## Open questions

- none
