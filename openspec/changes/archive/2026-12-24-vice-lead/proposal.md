## Why

The stakeholder (2026-12-23): "có thể thiết lập vai trò vice lead k, vì có những lúc anh Phi Le bận" (can we set up a vice lead role, because there are times when Phi Le is busy).

Asked whether the vice lead may hand over the leader role (`hand_over_leader`): "Không, việc này phải vào DB để chuyển." (No, that has to be done in the database.)

On everything else: "còn các tính năng còn lại giống với lead" (the remaining features are the same as the leader's).

Today the group has one leader, Phi Le, and every other person is a member (`member_role` is `leader | member`, migration `20261128000100_membership.sql`). Every leader function checks `role = 'leader'` through `is_leader` or `require_leader`, so when Phi Le is busy nobody else can assign a workout, cancel a park session or create an invite code.

## What Changes

- A new role, **vice lead**, a third value of `member_role`. The group keeps exactly one leader (index `memberships_one_leader` is unchanged); the vice lead is not a second leader.
- The leader makes a member of the group a vice lead and returns them to member, in the app (Q1, Q2). The member's level and training days stay as they are.
- A group may have any number of vice leads (Q4). The vice lead may not change the leader's own level or training days (Q10).
- The vice lead may do everything the leader may do, except hand over the leader role and change the leader's level or days. That means every leader-only check in the database today is granted to the vice lead:

| Area | Leader-only today (`require_leader()` or `is_leader(...)`) | Migration |
|---|---|---|
| Members and invites | `create_invite`, policy `invites_read` (so `active_invite`), `set_level` | `20261128000100_membership.sql`, `20261128001700_prototype_workflows.sql` |
| Training days | `leader_set_training_days`, `set_level_plan`, `member_schedule_overview` | `20261128000300_training_calendar.sql`, `20261128001500_member_schedule_overview.sql` |
| Workouts | `save_combo`, `delete_combo`, `save_lesson`, `duplicate_lesson`, `delete_lesson`, `assign_workout`, `delete_assignment`, `assignment_overview` | `20261128000400_workouts.sql`, `20261128001900_assignment_and_comment_notifications.sql`, `20261128001400_assignment_overview.sql` |
| Daily log | `day_skips` | `20261128000500_daily_log.sql` |
| Park sessions | `set_schedule`, `add_session`, `cancel_session`, `restore_session` | `20261128000200_park_sessions.sql` |
| Group cover | `add_photo` with kind `cover`, `group_photo_delete_target` (cover), storage policy "group media: leader deletes group cover" | `20261128001100_photo_paths.sql`, `20261128001700_prototype_workflows.sql`, `20261128001800_supabase_only_cover_removal.sql` |
| Challenges | `create_challenge`; commitment photos: policy `photos_read` (kinds `challenge_before`, `challenge_after`), `challenge_participant_photos`, storage policy "challenge photos: owner or leader read" | `20261128002200_challenge_checkin_grid.sql`, `20261128000200_park_sessions.sql`, `20261128001700_prototype_workflows.sql`, `20261128000900_supabase_only_storage_cron.sql` |
| Member profiles | `attendance`, `member_skips`, `strength_score` (still follows the member's privacy choice) | `20261128000600_community_profile.sql`, `20261128001000_member_skips.sql` |

- **Not granted:** `hand_over_leader` (`20261128002000_leader_handover.sql`). It is already revoked from every app user, the leader included, and stays an owner step in the database.
- The web app shows the vice lead every screen and control it shows the leader today (it checks `role === 'leader'` in `App.tsx`, `AssignScreen.tsx`, `CalendarScreen.tsx`, `Challenges.tsx`, `GroupScreen.tsx`, `SessionsScreen.tsx`, `PhotoParts.tsx`, `ProfileScreen.tsx`): the Giao bài tab, the Lịch shortcut to Giao bài, the Tập chung session controls, creating challenges, the group cover.
- The vice lead's role reads `Vice lead` where the leader's reads `Trưởng nhóm` (Q3).
- A personal-workout notification already names the person who assigned it (`from` is the display name of `auth.uid()` in `assign_workout`), so a workout assigned by the vice lead names the vice lead.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `membership`: one leader plus any number of vice leads; invite codes and levels for the leader and the vice lead (not the leader's level, Q10); appointing in `Từng thành viên`; the handover stays owner-only; the `Vice lead` label.
- `workout-library`: "Library is leader-managed" renamed and widened to the vice lead.
- `workout-assignment`: "Only the leader assigns" renamed and widened; last save wins between leader and vice lead (D3).
- `park-sessions`: schedule, extra sessions and cancelling for the vice lead.
- `challenges`: creating challenges, commitment-photo privacy (Q6, new copy) and the check-in grid rule name the vice lead.
- `training-calendar`: level defaults and the override (renamed) for the vice lead, except the leader's own days (Q10), the `Tự chọn` mark (Q7).
- `daily-log`: "Leader sees skips" renamed and widened.
- `profile`: "Leader member view" renamed and widened, with the visible texts of `Từng thành viên`.
- `notifications`: personal workouts name whoever assigned them; the settings text names the vice lead (D2).
- `community`: the group cover is managed by the leader and the vice lead (no baseline requirement existed for the cover).
- `app-shell`: Navigation names the vice lead; the vice lead's controls; permission messages (D1, D2); role changes while the app is open (Q8).

## Impact

- Database (new migration): a new `member_role` value; a way for the leader to appoint and return the vice lead; `is_leader` / `require_leader` (or their callers) accept the vice lead for every function in the table above and nowhere else; `hand_over_leader` unchanged. `member_schedule_overview` sorts and flags by `m.role` (Q7) and must return the role so `Từng thành viên` can show `Vice lead` (Q5); `set_level` and `leader_set_training_days` must refuse the vice lead when the target is the leader (Q10). The SA decides how.
- Web: `shared/api/types.ts` (`role: 'leader' | 'member'`), the role checks listed above, the member detail view in Giao bài (`MembersPanel.tsx`, Q5), the labels on Tôi and the Lịch shortcut (Q3). Trial API (`local/localApi.ts`) runs the same migrations.
- iOS: same web code, no native change.
- Knowledge (after approval, by the TL at close): `knowledge/product/roles.md` gains a vice lead column; `knowledge/decisions/privacy.md` says commitment photos are seen by the owner, the leader and the vice lead (Q6); the glossary gains `Vice lead`; a new decision `knowledge/decisions/vice-lead.md` (stable, approved 2026-12-23) records Q1–Q10 and D1–D3. This BR does not write them: the brief limits the PO to `openspec/changes/vice-lead/`.
- Prototype: a `[proto]` FB mirrors the label and the vice lead's screens; seed per Q9.
- Storage policies (challenge-photos read, cover delete) are not loaded by the PGlite tests or trial mode; their vice lead half is a manual check on `calis-dev` (SA note 9).
- Copy that changes: `AssignScreen.tsx:50` `Chỉ trưởng nhóm giao bài.` → `Chỉ trưởng nhóm và vice lead giao bài.` (D2); `NotificationSettings.tsx:58` `khi trưởng nhóm giao hoặc sửa bài riêng cho bạn` → `khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn` (D2); `Challenges.tsx:164` → `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and `Challenges.tsx:165` `Ảnh trước · chỉ bạn và anh Phi Le xem` → `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem` (Q6); `TrialBar.tsx:20` adds ` (vice lead)` for the vice lead (Q3); `labels.ts:53` `only the leader` → `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`, appointing keeps `Chỉ trưởng nhóm làm được việc này.` (D1).

## Out of scope

- Handing over the leader role, and any change to `hand_over_leader`.
- Changing the one-leader rule or the index `memberships_one_leader`.
- A vice lead appointing, removing or handing over to anyone (Q2).
- Any limit on the number of vice leads (Q4: no limit).
- New permissions the leader does not have today.
- Changing the expired-code message `Mã mời đã hết hạn. Nhờ anh Phi Le tạo mã mới.` or the cancel reason chip `Trưởng nhóm bận đột xuất`.
- Notifying a member when they are appointed or returned.
- Putting a real account into the vice lead role on `calis-prod` (a data step after release, asked separately).
- The push fallback sender `Trưởng nhóm` in `supabase/functions/send-push/deliver.ts:29`: stays unchanged, since `assign_workout` always sends the assigner's name and the fallback is used only when it is missing.

## Assumptions (defaults from the SA review, confirmed by the stakeholder at GATE 1, 2026-12-23)

- **D1** Permission messages: a leader function refused shows `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`; appointing or returning the vice lead refused shows `Chỉ trưởng nhóm làm được việc này.`
- **D2** Copy: `Chỉ trưởng nhóm giao bài.` → `Chỉ trưởng nhóm và vice lead giao bài.`; the notification settings text `khi trưởng nhóm giao hoặc sửa bài riêng cho bạn` → `khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn`.
- **D3** When the leader and the vice lead save a workout for the same target and day, the last save is kept with no warning, as today when Phi Le uses two devices (`assign_workout` deletes and inserts).

## Open questions

None open. The stakeholder answered at GATE 1 (2026-12-23) and approved the BR ("Duyệt").

| Q | Answer | In the specs |
|---|---|---|
| Q1 | The leader, in the app (recommended) | membership "Leader appoints the vice lead" |
| Q2 | A vice lead does not appoint or return anyone, themselves included (recommended) | membership "A vice lead cannot change who is vice lead" |
| Q3 | Label `Vice lead` (not the recommended `Phó nhóm`): Tôi tab `Vice lead · Nhóm {level}`, Lịch shortcut `Vice lead`, trial picker `(vice lead)`, buttons `Đặt làm vice lead` / `Thôi vice lead`, and "vice lead" in the Vietnamese texts | membership "Vice lead label", every text below |
| Q4 | No limit (not the recommended "at most one"): requirement "At most one vice lead" and its message removed; appointing the current vice lead again is still rejected | membership "Several vice leads at once" |
| Q5 | The member detail in Giao bài › `Từng thành viên`, applied at once without a confirm (recommended) | membership "Appointing in Từng thành viên" |
| Q6 | Yes (recommended): `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem` | challenges "Photo privacy" |
| Q7 | Like a member: join-date order, `Tự chọn` (recommended) | training-calendar "Vice lead's own days show as self-chosen" |
| Q8 | (a) (recommended): save rejected, the draft stays until the next role read, then Giao bài goes away without a question | app-shell "Role changes while the app is open" |
| Q9 | The trial seed has no vice lead (recommended) | no seed change |
| Q10 | No (not the recommended "yes"): the vice lead cannot change the leader's level or days; refused with `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` (stakeholder's choice of text); the leader still can | membership "Levels", training-calendar "Leader and vice lead override" |
| D1–D3 | Confirmed, with "vice lead" in the texts | app-shell "Permission messages", workout-assignment |
