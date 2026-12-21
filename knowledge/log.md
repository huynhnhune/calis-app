# Log

## 2026-12-21
- Change `ios-app-testflight` built (eight FBs merged into `change/ios-app-testflight`, not merged into `main`, not pushed, no deploy): Capacitor iOS shell with a build-time iOS bridge, Google sign-in by `ASWebAuthenticationSession`, APNs devices in `push_subscriptions` and delivery from `send-push`, iOS Thông báo settings, sign-out that removes the iPhone's device, unsaved workout kept across a WebView reload, native glue and icons, privacy page, demo-group script. M1 passed on calis-dev; M2–M14 and O1–O16 await the stakeholder. Integration: db 113/113, web 183/183, domain 22/22 on a quiet machine; visual parity times out the same on `main`.

## 2026-12-20
- BR of change `ios-app-testflight` approved by the stakeholder. Q8: submit Google-only; if Beta App Review rejects, internal TestFlight and a follow-up change for Sign in with Apple and in-app deletion. Q9: the demo group for Apple's reviewer keeps the current trial data with the members' real first names and group name, chosen knowingly (risk R5). [/decisions/ios-app.md](decisions/ios-app.md) is now stable.
- Gate 1 answers for `ios-app-testflight`: a native shell around the web app (WKWebView/Capacitor), built up to the first TestFlight build, TestFlight external testers by public link (Beta App Review, a demo group for the reviewer, privacy page names iOS), a hint against duplicate notifications, sign-out on iOS stops that iPhone's notifications, iOS 16.4+ from 375pt. Individual enrolment, the maintainer is Account Holder and uploads at least every 90 days. Still open: a plan if review rejects, demo group data ([/decisions/ios-app.md](decisions/ios-app.md)). [/decisions/infrastructure.md](decisions/infrastructure.md) notes the shell.
- Change `ios-app-testflight` proposed (plan only): the stakeholder asked for an iOS build (.ipa) through a paid Apple Developer account, keeping the web PWA. After the SA spec review, seven questions are open in [/decisions/ios-app.md](decisions/ios-app.md) (draft): technology, plan or build, TestFlight distribution, duplicate notifications, sign-out and notifications, account holder, iPhone models.

## 2026-12-17
- Repository made public so the stakeholder and collaborators can read the specs on GitHub. Links in this bundle are now relative to each file (`../decisions/x.md`) instead of bundle-root (`/decisions/x.md`), which GitHub resolved to 404; `scripts/okf_check.py` now fails on root-relative or broken links.

## 2026-12-16
- Change `google-sign-in` built (archived; merged into local `main` on 2026-12-16, not pushed): the sign-in screen has one `Đăng nhập bằng Google` button (PKCE), `Đăng xuất` on Tôi and on `Vào nhóm`, an unsaved workout asks first, the owner-only `hand_over_leader` function is added. Email sign-in code is removed, so Resend is no longer needed for sign-in. Real Google sign-in (M1–M10) and the Supabase and Google setup are the stakeholder's manual work; the scenario `Same email does not link accounts` is covered by M7 only (accepted exception). Report: `openspec/changes/archive/2026-12-16-google-sign-in/report.md`.
- BR of change `google-sign-in` approved by the stakeholder: sign-out on the Tôi tab and on `Vào nhóm`, signing out with an unsaved workout asks first, Phi Le's Google account becomes the leader in a one-time step with no linking by email, invite codes stay reusable for seven days, everyone uses Google. [/decisions/google-sign-in.md](decisions/google-sign-in.md) is now stable.
- Change `google-sign-in` proposed: the stakeholder asked to replace the emailed one-time code with Google sign-in through Supabase Auth, because nothing sends email yet. The invite code still decides membership. See [/decisions/google-sign-in.md](decisions/google-sign-in.md); [/decisions/member-invite.md](decisions/member-invite.md) now says Google instead of email.
- Change `seed-minimum-unreachable-fixture` built (archived, no spec delta): the trial seed gained the commit challenge "Thử thách 23 ngày" (min_rate 0.96, Đông with 12 entries) so the "Không thể đạt 96%" state can be seen and tested; the prototype mirrors it (ver 12) and the demo is rebuilt; new e2e test "Minimum no longer reachable". Integration: `npm run check` exit 0 (web 119, domain 22, database 89), e2e 33/33 on a private port. `docs/ui-spec.md` unchanged. Merged into local `main` on 2026-12-16 (not pushed).

## 2026-12-15
- Change `fix-comment-button-tap-target` built (archived, looks only, fast lane): the full user-role QA found the Nhóm comment toggle at 40px (it shared `.react` with the emoji pills; ui-spec §3 allows 40px only for reactions). The toggle is now 44px, `.reacts` got `align-items: center` so the pills stay 40px, the prototype mirrors it, and `layout.spec.ts` exempts only the emoji pills and measures the feed at 320, 360 and 390px. Integration: `npm run check` exit 0, e2e 32/32, visual:compare 2 seed-data diffs.

## 2026-12-14
- Change `polish-confirm-dialog-style` built (archived, looks only, fast lane without PO or SA): after `polish-unsaved-dialog` the stakeholder asked to redesign the pop-up "cho đúng style hiện tại của app và đẹp". The shared `ConfirmDialog` now has the app's heading, muted body text, two equal 48px buttons in the app's `.btn` style (the confirm one with a danger border and text; the app has no solid danger fill) and a 60% black backdrop; the prototype's pending dialog does the same. A fix round (FB-3) moved the photo dialog's `Xóa ảnh` / `Gỡ ảnh bìa` from the body into the footer beside `Đóng`. `docs/ui-spec.md` still has no dialog rule and is unchanged.
- Change `polish-unsaved-dialog` built (archived, looks only, no spec delta): the stakeholder said the unsaved-changes pop-up looked odd, not like the rest, and overflowed the screen (`Bỏ thay đổi?` cut its right button on a phone). The shared `ConfirmDialog` now has the app's card look (border, radius, spacing, title at `--fs-h2`, text at `--fs-body`) and a wrapping row of 44px buttons; the prototype's pending dialog does the same. Reading of "đồng bộ" built: the same look as the app's cards, one component for all confirm dialogs. `docs/ui-spec.md` has no dialog rule, so it is unchanged.
- Change `separate-assign-editor` built (archived): the leader asked to remove the `↑` `↓` row buttons and to give `Bài mới` / `Sửa bài` a screen of their own. The editor now replaces the Giao bài screen, has a back control that returns to where it was opened from, and has no `Hủy`; assigning, saving and deleting go back to Giao bài. Leaving through the bottom navigation keeps the draft. `canMoveRow` and `moveRow` are deleted. See [/decisions/separate-assign-editor.md](decisions/separate-assign-editor.md); `docs/ui-spec.md` §5 has the labels.
- Change `simplify-workout-assignment` built (archived): the leader approved the five Giao bài fixes and added moving rows, a day tap that opens nothing, and a new workout that starts empty (this reverses "starts from the last one"). The editor now asks before `Hủy` and before copying over hand-made changes, rows show hiệp/rep/giây/vòng and move with `↑` `↓`, a wrong number is marked on its row, and a resting level reads `· nghỉ`. Giving one workout to several levels is left for a later change. See [/decisions/simplify-assigning.md](decisions/simplify-assigning.md); `docs/ui-spec.md` §5 has the labels.
- `feature/leader-photos-push-e2e` is fully merged into `main` (PR #3): notifications, the Giao bài changes, the app team's `CLAUDE.md` and the two archived changes. New changes branch from `main`.

## 2026-12-13
- `workout-assignment` now has the Giao bài editor's behaviour as requirements and scenarios: it opens only for a chosen workout, starts from the last one, edits instead of writing over, replaces only deliberately, keeps unsaved work and asks before dropping it, and deletes only from the editor. All of it was already built and tested; the tests now carry the scenario names. `docs/ui-spec.md` §5 keeps only Giao bài's labels and layout (458 words, from 507). Notifications: an assigning action says "changed" only when every one of its days already had the member's workout, and deleting a workout sends nothing, to keep notifications few (the user decided on 2026-12-11). Change `document-assigning-behaviour`.
- The repo works through the app team (PO, SA, TL, three devs, two QEs) on the OpenSpec backbone: `CLAUDE.md` names the team, the proven commands, the definition of done and the test baseline. Every change goes through `/build-feature`.
- Giao bài: each workout on the day card has `Sửa` again, on the right of its name line with today's `x/y xong` pill just before it. It opens the workout as its ✓ cell does, and it works for personal workouts too, which before could only be opened from `+ Giao bài cho…`. The user wanted the leader to fix a mistake or change a workout from the workout itself. `Xóa` does not come back: a workout assigned by mistake is deleted with `Sửa`, `Xóa bài` and `Xác nhận xóa`. This reverses part of 2026-12-10. The prototype does the same. Change `add-edit-on-day-workouts`, which must be archived after `document-assigning-behaviour`.

## 2026-12-10
- Giao bài: the day card only shows the day's workouts; `Sửa` and `Xóa` left it. A ✓ cell opens a group's workout as `Sửa` did, the day card's `+ Giao bài cho…` a person's; `Xóa bài` sits beside the `Sửa bài` heading and asks inline. The prototype does the same.

## 2026-12-09
- Notifications: a personal workout sends one notification per assigning action with the leader's real name and the days ("4 ngày từ T6 27/11"), and "Bài tập của bạn đã thay đổi" when an existing one is edited; before, each day was one notification, every edit notified again and the text always said "Anh Phi Le". New: the author of a feed post is notified when someone else comments (reactions stay silent). Change `notify-personal-workouts-and-comments`, migration `assignment_and_comment_notifications`.
- Tập chung: the leader's fixed weekly schedule opens like the prototype's fold (▶ marker, body text, dashed day buttons, "Giờ tập", the note that sessions are made two weeks ahead); it was a green link with a chevron and a rule above. Saving stays explicit in the app.
- Member profile (leader): "Giao bài riêng" sits on the Level select's line at its height (44px); it was taller and floated above it, in the prototype too.
- Giao bài no longer writes a new workout over one that exists: in `Giao cho`, a group or member that already has a workout that day is marked `· đã có bài`, and picking it opens that workout as `Sửa bài` (asking first if unsaved work would be dropped). The day card no longer guesses with `+ Giao bài`, and has no buttons that come and go: one select, `+ Giao bài cho…`, lists every group and person training that day, `· đã có bài` on those that have one (picking it opens `Sửa bài`). The quick day picks add only days without a workout (`Ngày chưa giao · 7 ngày tới`); they used to take every training day and replace workouts already there. The question before dropping work says `chưa giao` for a new workout and `chưa lưu` for changes (`Bỏ thay đổi?`), counts more than two days, and its safe button reads `Tiếp tục soạn` / `Tiếp tục sửa` instead of `Hủy`. A personal workout's results read `Kết quả`. The prototype does the same. Also: a test for deleting a workout in the database (`delete_assignment`), and a flaky "Giao bài riêng" test fixed.

## 2026-12-08
- Demo v5 published to GitHub Pages: the prototype of 0.5.1 (tag `v5` in `calis-demo`).
- Version 0.5.1 (tag `v0.5.1`): Giao bài keeps the workout being written and the day looked at when the leader goes to Thư viện, Thành viên or another screen, until the page reloads; days that have passed drop out and a link from Lịch shows its own day. A lesson or member from the other tabs asks before replacing unsaved work. The prototype does the same (the Lịch card no longer closes the draft).
- Version 0.5.0 (tag `v0.5.0`), the first numbered version: `package.json` of the repo and `apps/web`.
- Giao bài simplified for the leader: one editor (`Bài mới` / `Sửa bài`) opened from a plan cell, `Sửa`, `+ Giao bài`, a lesson or a member; it starts from the target's last workout and says which; the reason sits under a disabled button; replaced days are named first; unsaved work is never dropped without asking; looking at another day keeps the draft; deleting asks inline. A lesson from the library fills the first group and day still open; `Giao bài riêng` opens the member's own workout if there is one. See `docs/ui-spec.md` §5.
- The leader's calendar shortcut reaches only the two weeks Giao bài plans and says which groups are still open that day.
- Trial data no longer repeats one template: each level has its own workout and note today (the prototype's), the last workout of each level, Nâng cao tomorrow, Nền tảng on its next training day, and Đông's own workout without dips. The prototype seed (v11) matches.
- Combos read with exercise names ("5 Pull-up + 10 Push-up") in the workout card and lesson lists; they showed ids.
- The prototype follows "say it once per screen" and the new Giao bài; its Chakra build now shows a textarea's starting text (a workout's note was blank when editing).

## 2026-12-07
- Trial data: "Core 30 ngày" now starts two days ago so its sample check-ins fall inside it; the ranking showed 200% because they were dated before the start. Real data cannot do this (only `log_challenge` writes entries, one a day, inside the dates).
- Icons unified: Lucide through react-icons, listed once in the app and generated into the prototype; a test fails when they drift. A hand-copied tree icon had lost part of its path. See `docs/ui-spec.md`.
- Each screen says a fact once: attendees only in "Cả nhóm", no default session title or repeated cancel label, no feed kind under the sentence, challenge minimum and participant count once, no profile streak pill or top-skill tile, highlighted metrics left out of "Chỉ số khác", level once on a member profile. The leader can now edit an assigned workout, not only delete it. See `docs/ui-spec.md`.
- Prototype regressions from the Chakra restyle fixed and the app brought in line on Lịch, Tập chung, Nhóm and Tôi: icon scale 14 · 18 · 22px (navigation back to 22px), one chevron size, numbers bold again, a readable disabled primary button, the streak tile flame throughout, the member picker no longer running under its arrow. See `docs/ui-spec.md`.

## 2026-12-02
- Visual comparison with the prototype fixed (it rendered the prototype at desktop width) and the Group screen brought in line: header with member picker, member colours, compact challenge list with detail view, feed posts with avatar, kind, time and comments. See [/decisions/e2e-trial-mode.md](decisions/e2e-trial-mode.md).

## 2026-11-28
- End-to-end strategy decided: trial mode runs the real migrations in the browser (PGlite) for Playwright. See [/decisions/e2e-trial-mode.md](decisions/e2e-trial-mode.md).
- Web Push decided: opt-in after a tap, Home Screen required on iPhone, queue claimed by a per-minute Edge Function. See [/decisions/web-push.md](decisions/web-push.md).
- Photo storage decided: private buckets, owner folders, 1600px on-device resize, one-hour signed links. See [/decisions/photo-storage.md](decisions/photo-storage.md).
- Leader workspace built: library, members, schedule settings (OpenSpec change add-leader-management-ui).
- Applied the UI spec: one type scale, 11px floor, 44px tap targets, English metric names. See [/decisions/ui-spec.md](decisions/ui-spec.md).
- Demo v4 published to GitHub Pages.
- Knowledge bundle and OpenSpec baseline created from the prototype.

## 2026-11-27
- Calendar home trimmed to essentials; park sessions moved to their own tab; past sessions keep workout history ([/decisions/history-snapshots.md](decisions/history-snapshots.md)).
- Default park location hidden everywhere.
- Leader member profile: body metrics follow each member's privacy choice ([/decisions/privacy.md](decisions/privacy.md)).

## 2026-11-26
- Information architecture set by the leader: calendar first ([/product/information-architecture.md](product/information-architecture.md)).
- Streak freezes removed ([/decisions/streak-rules.md](decisions/streak-rules.md)).
- Members choose their own training days, effective tomorrow ([/decisions/self-schedule.md](decisions/self-schedule.md)).
- Commitment challenge "Core 30 ngày" defined ([/decisions/commit-challenge.md](decisions/commit-challenge.md)).
- Infrastructure chosen: Supabase Free + Cloudflare Pages ([/decisions/infrastructure.md](decisions/infrastructure.md)).
- Process chosen: SDD with OpenSpec, TDD, OKF ([/decisions/process.md](decisions/process.md)).

## 2026-11-25
- Project started: calisthenics app for a group of ten friends training at Công viên Lê Văn Tám.
