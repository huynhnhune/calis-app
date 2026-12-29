---
type: "Concept"
title: "App overview"
description: "One-page summary of what the app does, how it is built and where it stands; updated with every change."
status: "stable"
tags: [product, overview]
---

# App overview

**Last updated:** 2026-12-29 (change `edit-challenge` built and closed on `change/edit-challenge`, not merged into `main`, not pushed, migrations `20261128002600` and `20261128002700` on calis-dev and not yet in production; before it, change `library-form-fixes` merged into `main`; before it, change `vice-lead` built and closed on `change/vice-lead`, not merged into `main`, not pushed, its two migrations `20261128002300` and `20261128002400` not applied to Supabase; version 0.5.2; change `challenge-checkin-grid` is merged into `main` and pushed, its migration `20261128002200_challenge_checkin_grid.sql` not yet applied to Supabase; `ios-app-testflight` and `play-store-twa` are merged into `main` and pushed, with no APNs key, TestFlight build or real Play signing fingerprint yet)

A one-page map of the app. Details and reasons live in the linked decisions and in `openspec/specs/`; when they disagree, they win and this page is fixed.

## What it is

- A training app for a group of ten friends who do calisthenics at Công viên Lê Văn Tám. One leader: Phi Le.
- Web PWA first; an iOS app is a Capacitor shell around the same web code (built, not yet released to TestFlight), both on the same Supabase project ([/decisions/ios-shell.md](../decisions/ios-shell.md)).
- Interface in Vietnamese; standard metric names stay English. Code, specs and documents in English ([/decisions/language.md](../decisions/language.md)).
- **Business rules live in Postgres** (SQL functions, views, row-level security); clients render data and call RPCs, so web and iOS cannot disagree ([/decisions/architecture.md](../decisions/architecture.md)). "Today" is computed in `Asia/Ho_Chi_Minh`.

## Navigation

Bottom tabs **Lịch · Tập chung · Nhóm · Tôi**, plus **Giao bài** for the leader and vice leads (badge only when a day in the next week has no workout). The calendar answers first: is there a park session today, and who is going ([/product/information-architecture.md](information-architecture.md)).

## Features by capability

Each row is one spec in `openspec/specs/<capability>/spec.md`.

| Capability | What it covers |
|---|---|
| `membership` | One leader per group, and any number of vice leads (`Vice lead`) the leader appoints in Giao bài › Thành viên; a vice lead does everything the leader does except appointing, the handover and changing the leader's own level or days ([/decisions/vice-lead.md](../decisions/vice-lead.md)). Invite codes like `LVT-7Q2K`, valid seven days, a new one invalidates the old. Everyone signs in with Google (no email, code or password; `Đăng xuất` on Tôi and on `Vào nhóm`; an unsaved workout is asked about first). Joining by code puts the member at level `base`. Phi Le's Google account becomes the leader in a one-time owner step (`bootstrap_group`, or `hand_over_leader` when a group exists); accounts are never linked by email. Levels: Foundation `base`, Intermediate `mid`, Advanced `adv`, set by the leader ([/decisions/member-invite.md](../decisions/member-invite.md)). |
| `training-calendar` | Default training days per level; members choose their own days, effective **tomorrow**; leader override is immediate ([/decisions/self-schedule.md](../decisions/self-schedule.md)). Daily confirmation: park / self / rest. Streak only for daily trainers, reset on any missed or rest day, no freezes ([/decisions/streak-rules.md](../decisions/streak-rules.md)); others see a weekly count. Training on a rest day shows as "thêm" ([/decisions/voluntary-rest.md](../decisions/voluntary-rest.md)). |
| `daily-log` | Tick each item or skip it with a reason; the day completes when every item is done or skipped ([/decisions/skip-with-reason.md](../decisions/skip-with-reason.md)). Completing stores a snapshot that history shows instead of the current plan ([/decisions/history-snapshots.md](../decisions/history-snapshots.md)). The leader sees skips. |
| `park-sessions` | Tuesday and Thursday 18:00, generated 14 days ahead. Leader changes weekdays/time, adds extra sessions, cancels with a required reason (cancelled sessions stay visible). RSVP is "Tham gia" or "Không". Check-in and session photos. The home park is never displayed ([/decisions/park-sessions.md](../decisions/park-sessions.md)). |
| `workout-library` | Exercises (unit `rep` or `s`), combos (`5md` = 5 pull-ups + 10 push-ups, assigned in rounds), lessons in five sections: warm-up, skill, main strength, accessory/core, cool-down. Managed by the leader and the vice lead ([/domain/workouts.md](../domain/workouts.md)). |
| `workout-assignment` | Assign to a level or a person (person replaces level for that day), many dates at once. One editor, a screen of its own in place of Giao bài (no plan, day card or tabs while it is open; a back control `← Giao bài`, `← Giáo án` or `← {member}` returns to where it was opened from), opens from a plan cell (✓ edits, + writes a new one), a workout's `Sửa` on the day card, the day card's `+ Giao bài cho…`, a lesson or a member: a new workout starts empty and names a source only after the leader copies a lesson or an earlier workout (copying over hand-made changes, and going back with unsaved work, ask first; there is no `Hủy`); each row says what its numbers mean (hiệp, rep, giây, vòng), and rows do not move (the `↑` `↓` buttons were removed on 2026-12-14); a resting level reads `· nghỉ` in `Giao cho`; a day tap in the plan opens nothing; one day by default, more days one tap away; a disabled button shows its reason; the day card has one select, the same every day, listing every group and person training that day (one with a workout is marked and opens it); a target that already has a workout that day is marked `đã có bài` and opens it for editing instead of writing over it; quick picks add only days without a workout, and a day that has one is replaced only when tapped and named first; the question before dropping work says `chưa giao` or `chưa lưu`; unsaved work is never dropped without asking; leaving through the bottom navigation keeps the draft until the page reloads, and coming back to Giao bài shows the editor again; assigning, saving and deleting go back to Giao bài on the workout's day. Editing saves for the same target and day (which replaces it); giving it to another target makes a new one and keeps the original. Each workout on the day card has `Sửa` (2026-12-13), which opens it as its ✓ cell does, and no `Xóa`: deleting is in the editor of an assigned workout (`Xóa bài`, asked inline). Resting members get nothing. 7-day planning grid shows which levels lack a workout; the leader's calendar shortcut says which groups are still open that day. Leader only. |
| `challenges` | Ranked challenges and commitment challenges (the leader and vice lead edit, delete and cancel them: see "Where it stands"), with a read-only check-in day grid of the member's own days on commit and consistency challenges ("Core 30 ngày": minimum 75%, 23 of 30 days). Joining needs a before photo; after photo opens in the last three days; one check-in per day; warning when the minimum is out of reach ([/decisions/commit-challenge.md](../decisions/commit-challenge.md)). |
| `community` | Automatic feed events, reactions, comments, pokes, album and photo sharing. |
| `profile` | Fitness tests every two weeks (Max Push-ups, Max Pull-ups, Max Dips, Plank, Dead Hang), skill ladders of five stages (Front lever, Planche, Handstand, Muscle-up), Strength Score = (pull-ups + push-ups + dips) / body weight, strengths per area ([/domain/levels-and-skills.md](../domain/levels-and-skills.md)). Leader member view. |
| `notifications` | 21:00 reminder for unfinished training days; notifications for pokes, cancelled sessions the member answered, personal workouts (one per assigning action, naming the leader and the days; it says "changed" only when every one of those days already had the member's workout) and comments on the member's own feed post. Deleting a workout and reactions send nothing. Opt-in only ([/decisions/web-push.md](../decisions/web-push.md)). |
| `app-shell` | Navigation, phone layout rules, trial mode. |

**Privacy:** each member shows body metrics as hidden, percent change only, or full values; the leader follows the same choice but always sees training data. Commitment-challenge photos are visible to the owner, the leader and vice leads only, never in the feed ([/decisions/privacy.md](../decisions/privacy.md)).

**Roles:** what a member, the leader and a vice lead can do is in [/product/roles.md](roles.md), enforced by row-level security.

## Technology

| Layer | Choice |
|---|---|
| Web app | React 19, Vite 8, TypeScript 7, TanStack React Query 5, PWA manifest (`apps/web`, package `@calis/web`) |
| Shared logic | Pure TypeScript presentation helpers (`packages/domain`, `@calis/domain`) |
| Backend | Supabase Free: Postgres with RLS, Auth (Google, PKCE redirect), Storage, Edge Functions, pg_cron + pg_net (`supabase/`, `@calis/db`) ([/decisions/infrastructure.md](../decisions/infrastructure.md)) |
| Photos | Private buckets `group-media` and `challenge-photos`, paths `<group id>/<owner id>/`, resized on the phone to 1600px JPEG 0.8, shown through one-hour signed links ([/decisions/photo-storage.md](../decisions/photo-storage.md)) |
| Push | Standard Web Push with VAPID. Triggers and the 21:00 job write `notification_queue`; the `send-push` Edge Function runs every minute, claims rows so each is sent once, and drops subscriptions answered with 404/410. iPhone needs Home Screen install (iOS 16.4+) |
| iOS app | Capacitor 9 shell (`apps/ios`) that bundles the web build made with `VITE_IOS=1`; bundle id `vn.calislvt.app`, iOS 16.4+, iPhone only. All iOS code is behind `apps/web/src/shared/ios/iosBridge.ts`, aliased to an inert module in the web build (CI greps the web build for `capacitor`). Google sign-in by `ASWebAuthenticationSession` and PKCE; session and APNs token in native storage; APNs devices are `kind = 'apns'` rows in `push_subscriptions`, sent by the same `send-push` function; distribution by TestFlight public link ([/decisions/ios-shell.md](../decisions/ios-shell.md)) |
| Hosting | Cloudflare Pages, 0 VND per month |
| Design system | Be Vietnam Pro only, nine-token type scale with an 11px floor, Lucide icons via react-icons shared with the prototype, icon scale 14 · 18 · 22px, 44px tap targets, Chakra UI v3 components; tokens in `apps/web/src/shared/styles/tokens.css`, full spec `docs/ui-spec.md` ([/decisions/ui-spec.md](../decisions/ui-spec.md)) |
| Tests | Database: Vitest on PGlite, no Docker (`supabase/tests`). UI: Vitest + Testing Library + jsdom against a fake API. End to end: Playwright on a 360–390px phone screen in trial mode, plus visual comparison with the prototype (pixelmatch) |
| Process | OpenSpec (every scenario maps to a test with the same name), TDD, OKF for this bundle ([/decisions/process.md](../decisions/process.md)) |
| Runtime | Node from `.nvmrc`, npm workspaces monorepo |

**Trial mode** (`npm start` from the repo root, same as `npm run dev:local -w @calis/web`): the real migrations run in the browser on PGlite with a seeded ten-member group; the "Đang xem với tư cách" picker switches member; data is lost on reload. Playwright runs against it. It does not cover Supabase Auth email, Storage policies or real push delivery; those are checked by hand on the dev project ([/decisions/e2e-trial-mode.md](../decisions/e2e-trial-mode.md)).

## Repository map

| Folder | Holds |
|---|---|
| `apps/web/src/features/` | `assignments`, `calendar`, `community`, `onboarding`, `park-sessions`, `profile` |
| `apps/web/src/shared/` | API layer (`api/`: Supabase, local PGlite, types), photos, push, shared components, styles |
| `apps/web/e2e/` | Playwright journeys, layout checks, visual parity |
| `supabase/migrations/` | Schema, RLS and functions, applied in order |
| `supabase/functions/send-push/` | Push delivery Edge Function |
| `openspec/specs/` | Eleven capability specs; finished changes in `openspec/changes/archive/` |
| `knowledge/` | This bundle: decisions, domain, product |
| `prototype/`, `demo/` | Reviewed prototype and its standalone build, the visual reference ([/references/prototype.md](../references/prototype.md)) |

## Where it stands

- Archived OpenSpec changes: baseline from prototype, leader management UI, photo and challenge flows, push notifications, end-to-end tests (all 2026-11-28); notify-personal-workouts-and-comments (2026-12-09); document-assigning-behaviour and add-edit-on-day-workouts (2026-12-13); simplify-workout-assignment and separate-assign-editor (2026-12-14).
- `feature/leader-photos-push-e2e` is fully merged into `main` (PRs #1–#3, the last on 2026-12-14); new changes branch from `main`. It brought migrations `assignment_overview`, `member_schedule_overview`, `photo_feed`; shared `Avatar`; visual parity spec.
- Version 0.5.1 (2026-12-08, tag `v0.5.1`): Giao bài keeps the workout being written across tabs and screens. 0.5.0 (tag `v0.5.0`) was the first numbered version (root and `apps/web` `package.json`).
- Duplicate information removed screen by screen on 2026-12-07 (rule in `docs/ui-spec.md` §5, "Say it once per screen"), and the prototype follows the same rule since 2026-12-08.
- Giao bài simplified for the leader on 2026-12-08 (rules in `docs/ui-spec.md` §5); the prototype mirrors it. Trial data now gives each level its own workout and note today (the same as the prototype seed, v11), the last workout of each level, two days planned ahead and Đông's own workout.
- Trial sample data (2026-12-16) also has a commitment challenge "Thử thách 23 ngày" (min_rate 0.96) in which Đông has 12 entries, so the minimum is already unreachable and the row shows the pill "Không thể đạt 96%". The prototype mirrors it (seed v12) and `demo/index.html` is rebuilt.
- `workout-assignment` describes the Giao bài editor as built (opening, starting point, editing instead of overwriting, deliberate replacing, keeping and dropping unsaved work, deleting) since 2026-12-13; `docs/ui-spec.md` §5 keeps only its labels and layout.
- Giao bài made easier on 2026-12-14 (change `simplify-workout-assignment`, archived; decisions in [/decisions/simplify-assigning.md](../decisions/simplify-assigning.md)): the editor starts empty, asks before closing or copying over work, shows units and marks the wrong number (its row-move buttons were removed the same day by `separate-assign-editor`); the prototype mirrors it. Open: the day chips are 7 columns and 23px wide at 320px (the rule is 44px tall, met); a three-digit seconds value is clipped in its 44px box.
- Giao bài editor on its own screen on 2026-12-14 (change `separate-assign-editor`, archived; decisions in [/decisions/separate-assign-editor.md](../decisions/separate-assign-editor.md)): `Bài mới` and `Sửa bài` leave the Giao bài screen, `Hủy` and the row move buttons are gone, and the move helpers are deleted from `packages/domain`; the prototype mirrors it. Open: the day chips are 7 columns and 23px wide at 320px (the rule is 44px tall, met); a three-digit seconds value is clipped in its 44px box; the copy select's placeholder is clipped at 320px.
- Confirm dialogs polished on 2026-12-14 (change `polish-unsaved-dialog`, archived, looks only): the shared `ConfirmDialog` is a card with the app's border, radius and spacing, a title at the card-title size and a wrapping row of 44px buttons, so `Bỏ thay đổi?` no longer overflows a phone; the prototype mirrors it. Open: the prototype's dialog was checked by its CSS, not opened on screen.
- Confirm dialogs restyled on 2026-12-14 (change `polish-confirm-dialog-style`, archived, looks only): the shared dialog now uses the app's heading, muted text, two equal 48px buttons (`btn` and `btn danger` with a danger border), and a 60% black backdrop; the prototype's unsaved-changes dialog mirrors it. The photo dialog (`Ảnh phóng to`) puts `Xóa ảnh` / `Gỡ ảnh bìa` and `Đóng` in the same footer. Open: the cover-photo label `Gỡ ảnh bìa` was not opened on screen; the prototype's photo view is still its own dark lightbox that deletes at once, with no confirm step.
- Comment toggle made a proper tap target on 2026-12-15 (change `fix-comment-button-tap-target`, looks only, fast lane): found by a full user-role QA, the `Bình luận` toggle on Nhóm shared `.react` with the emoji pills and was 40px (13 of them at 320px). It is now 44px (`.react.comment-toggle`); the `.reacts` row has `align-items: center` so the taller toggle does not stretch the pills, which stay 40px as ui-spec §3 says. The prototype mirrors it; an e2e check measures both at 320, 360 and 390px.
- Check-in day grid added on 2026-12-20 (change `challenge-checkin-grid`, merged into `main` on 2026-12-22; decisions in [/decisions/challenge-checkin-grid.md](../decisions/challenge-checkin-grid.md)): a joined commit or consistency challenge shows one cell per day (checked = flame fill, today = flame outline, missed = neutral, upcoming = outlined) from the new SQL function `challenge_days`; on a commit card the grid replaces the progress bar (the pill and the line `x/y ngày cần đạt` stay); a consistency card shows the grid and `{x}/{target} ngày` (`{x} ngày đã check-in` for old ones without a target); a new consistency challenge needs a whole-number target above 0 (database check and form field `Mục tiêu (số ngày)`). Trial seed gains "Chăm chỉ 30 ngày" for Đông. The prototype mirrors it (seed v13). Open: visual parity run and manual check M1 (Vietnam time at 00:30) not run; e2e journeys assert "Core 30 ngày" instead of "Thử thách 23 ngày" (DB tests cover the spec data); the prototype's cell text is 12px against the app's caption token.
- Change `vice-lead` built and closed on 2026-12-24 (branch `change/vice-lead`, seven FBs, report in `openspec/changes/archive/2026-12-24-vice-lead/report.md`; not merged into `main`, not pushed): the `vice_lead` role, `set_vice_lead`, `is_leader` widened, the leader-target guard, the Giao bài mark and button, the trial picker. Not verified: the storage half (M1 on `calis-dev`), the browser checks of `Đổi ảnh`, `Gỡ ảnh bìa` and the challenge join text. Decisions: [/decisions/vice-lead.md](../decisions/vice-lead.md).
- Change `edit-challenge` built and closed on 2026-12-29 (branch `change/edit-challenge`, twelve FBs, report in `openspec/changes/archive/2026-12-29-edit-challenge/report.md`; not merged into `main`, not pushed; migrations `20261128002600_edit_challenge.sql` and `20261128002700_rejoin_before_photo.sql` are on calis-dev and not yet in production, where calis-prod is at `20261128002500`): the leader and the vice lead edit an upcoming challenge (every field; the type locks once someone has joined; the start day not in the past), rename a running one (name, description and reward only), delete an upcoming one (before photos kept, shown nowhere) and cancel a running one (data kept, nobody penalised, shares stop at the cancel day, every action refused, pill `Đã hủy`, folded into `Đã kết thúc (n)`). Two editors: the later save is refused (`version` column). Nobody is notified. Rules and locks live in the database (`update_challenge`, `delete_challenge`, `cancel_challenge`, `lock_challenge`); decisions in [/decisions/edit-challenge.md](../decisions/edit-challenge.md) and [/decisions/challenge-edit-architecture.md](../decisions/challenge-edit-architecture.md). Older iPhone builds keep `Check-in hôm nay` on a cancelled consistency challenge (refused cleanly; checked on the old web client in trial mode, not on a real iPhone). Challenge page: exercise rows keep the dose on one line.
- Since 2026-12-13 every change goes through the app team (PO, SA, TL, three devs, two QEs) with `/build-feature`; see `CLAUDE.md`.
- Visual parity with the Chakra prototype (`prototype/chakra`, built from `prototype/index.html`): all four tabs and the leader screens within the 15% limit on 2026-12-08, light and dark. What still differs is seed data (the trial group has a park session today, level rest days follow the real plans) and spec rules that win over the prototype (only the leader creates challenges or sets the cover).

- Change `ios-app-testflight` built on 2026-12-21 (branch `change/ios-app-testflight`, eight FBs, later merged into `main` locally with the stakeholder's consent, not pushed): the iOS shell, APNs delivery, a demo group for Apple's review (`npm run seed:demo -w @calis/db`), the privacy page naming the iOS app. M1 (APNs reachable over HTTP/2 from the Edge Runtime) passed on calis-dev on 2026-12-21; M2–M14 and the Apple, Supabase and Google steps O1–O16 are still open and stakeholder-gated (README, "iOS app").
- Change `play-store-twa` built on 2026-12-21 (branch `change/play-store-twa`, six FBs, not merged into `main`, not pushed, not deployed, still active): the Android app is the existing web app packaged as a Trusted Web Activity for Google Play internal testing (package `vn.calislvt.app`, Play App Signing, address on `*.pages.dev`, no public listing, up to 100 testers so 10 to 12 members fit). Built: Android icons and manifest (192/512 PNG, maskable), `assetlinks.json` with a placeholder fingerprint plus `_headers` and `npm run check:assetlinks`, ignore rules for key files, the privacy sentence for Android, `apps/android/twa-manifest.json`, the maintainer guide `docs/android-play.md`, and built-site e2e checks. Waiting for the stakeholder: the Play Console account, the exact `*.pages.dev` address, the upload build and the real SHA-256 fingerprint, then deploy. The change is archived only after that fingerprint is deployed. iOS status is unchanged (see the previous line). Details: [/decisions/android-app.md](../decisions/android-app.md).

## Open questions

- How skill level-ups are verified; option B (leader approves only hard stages) recommended ([/decisions/skill-verification.md](../decisions/skill-verification.md)).
- The commitment-challenge penalty; placeholder "Bao nước cả nhóm sau một buổi tập chung" ([/decisions/challenge-penalty.md](../decisions/challenge-penalty.md)).
- Each member's real level ([/decisions/member-levels.md](../decisions/member-levels.md)).
- Two Supabase projects as dev and prod ([/decisions/dev-environments.md](../decisions/dev-environments.md)).

## Limits to watch

Supabase Free: 500 MB database, 1 GB storage, 5 GB egress, pause after 7 idle days. Planned mitigations: daily keep-alive ping, weekly `pg_dump` backup, move photos to Cloudflare R2 near 1 GB.

## Keeping this page current

Update it in the same change whenever a feature, capability, technology, decision status, open question or the "Where it stands" list changes, and bump **Last updated**. Add the matching line to [/log.md](../log.md) as usual.
