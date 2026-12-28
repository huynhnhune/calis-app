# Proposal: Fixes from the stakeholder's phone test

## Why

The stakeholder tested the iOS build on a phone (2026-12-17 to 2026-12-23) and listed problems in chat ("Tổng hợp lỗi App Calis"). On 2026-12-23 he chose this round's scope: items 1, 3, 5, 6, 9 and 10. He chose "Bỏ ở mọi tab" for the brand bar and "Khóa hẳn sau check-in" for answers after a check-in.

## What Changes

- **1. Group summary.** "Cả nhóm hôm nay" said "Chưa ai xác nhận" while two members were resting, because the summary left out the resting group. It now counts every group, resting included.
- **3. Brand bar.** The "CALIS LÊ VĂN TÁM" bar is shown only in trial mode, where it holds the member switch. The status bar area is covered so scrolled content no longer shows through it.
- **5. Zoom on iPhone.** Text fields were 15px; iOS zooms into any field under 16px and stays zoomed, which pushed screens sideways and cut off the tab bar. Fields are now 16px.
- **6. Answer after check-in.** A member who checked in could still answer "Không", and was then counted as both "không đến" and "đã check-in". After a check-in the answer is locked in the database (`answer_session`, `confirm_day`), the buttons are hidden, and each member is counted once. A new migration repairs answers changed after a check-in.
- **9. Slow buttons.** Every answer reloaded all of the app's data before the button changed. Answers, day choices and skill steps now show at once and roll back on an error; only the affected data is reloaded.
- **10. Rest-day self-training.** On a rest day the "Ngày nghỉ theo lịch · Ghi nhận buổi tự tập thêm" card showed before any choice, next to the "Tự tập" button, so there were two ways to say the same thing. The card now appears only after choosing "Tự tập", as "Tự tập ngày nghỉ · Hoàn thành buổi tự tập", and the "chưa giao bài" warning is not shown on such a day.

- **2. Empty feed.** Bảng tin stayed blank on the real database (photos reached only Album). The feed query embeds the actor's profile as `profiles(display_name)`, but `reactions` (with `event_id` and `user_id` in its primary key) is a second path from `feed_events` to `profiles`, so Supabase rejects the embed as ambiguous; trial mode reads SQL directly and never showed it. The embed now names `feed_events_actor_fkey`, and a failed feed shows an error. Added after the stakeholder's iPhone test on 2026-12-23 ("Bảng tin vẫn trống trơn").

- **Check-ins off the feed.** Bảng tin no longer shows "đã check-in buổi tập chung", old events included. Both feed queries leave them out before the limit of 50. Check-ins, streaks, statistics and the stored events are unchanged; no migration. Added on 2026-12-24 at the stakeholder's request, relayed from another session ("Không cần thông báo này, sẽ làm loãng bảng tin").

Out of scope this round: 4 (custom metrics), 7 (stepping a skill back), 8 (explaining records).

## Capabilities

### Modified Capabilities
- `park-sessions`: answers are locked after a check-in.
- `training-calendar`: group summary counts resting members; self-training on a rest day.
- `app-shell`: no brand bar outside trial mode; 16px fields; immediate feedback.
- `community`: a failed feed says so; check-ins are not shown.
- `notifications`: the comment example uses a streak milestone, because check-ins are no longer on the feed.

## Impact

- `supabase/migrations/20261128002500_lock_answer_after_checkin.sql` (new); must be pushed to `calis-prod` before the web deploy.
- `apps/web/src`: Calendar, Sessions, Profile, App shell, CSS, `shared/refresh.ts`.
- `prototype/index.html`, `demo/index.html`: the same UI changes (items 1, 5, 6 and 10, and check-ins off the feed); the brand bar stays, since the prototype always has the member switch.
