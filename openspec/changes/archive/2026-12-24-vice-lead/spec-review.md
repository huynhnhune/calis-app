# Spec review: vice-lead

Reviewer: SA · 2026-12-23 · BR: `proposal.md`, `specs/membership/spec.md`, `specs/app-shell/spec.md`

**Verdict: ready** (after the recheck on 2026-12-23, see "Recheck" at the end; the first pass was needs-revision)

Checked: 13 requirements (11 membership, 2 app-shell), 56 scenarios. `openspec validate vice-lead --strict` passes.

Code read: `supabase/migrations/*` (every `require_leader()` / `is_leader(` call site, `20261128002000_leader_handover.sql`, `20261128001500_member_schedule_overview.sql`, `20261128001900_assignment_and_comment_notifications.sql`, `20261128000600_community_profile.sql`), `supabase/tests/harness.ts`, `supabase/functions/send-push/deliver.ts`, `apps/web/src/app/{App,TrialBar,main}.tsx`, `shared/{useMe,labels,PhotoParts}.ts(x)`, `features/{assignments/AssignScreen,assignments/MembersPanel,calendar/CalendarScreen,park-sessions/SessionsScreen,community/GroupScreen,community/Challenges,profile/ProfileScreen,profile/NotificationSettings}.tsx`, `shared/api/local/{localApi,localDb,seed}.ts`, current specs in `openspec/specs/*`, `knowledge/decisions/privacy.md`.

## Claims about existing behaviour: verified

- The leader-only list in `proposal.md` is **complete**. Every `require_leader()` / `is_leader(` call site in the migrations (30 sites: 26 functions, 4 policies) is in the table, and nothing else checks `role = 'leader'` except `member_schedule_overview` (sort and `self_managed` flag, Q7) and `hand_over_leader`. `body_summary` is not leader-specific, so leaving it out is correct.
- `hand_over_leader` is revoked from `public, anon, authenticated` (`20261128002000_leader_handover.sql:22`). Handing over to the vice lead upserts that row to `role = 'leader'` and sets the old leader to `member`, so "the group has no vice lead" afterwards holds.
- `assign_workout` puts `from` = display name of `auth.uid()` (`20261128001900...sql:35`), so a personal workout from the vice lead names the vice lead. Verified.
- The web role checks are where the proposal says. `Challenges.tsx` has two (`:37` create button, `:108` commitment-photo query). `CalendarScreen.tsx:73` shows the member reminder only for `role === 'member'`, so a vice lead sees the shortcut and no reminder once `:48` accepts the vice lead.

## Findings

### 1. fix-first: current specs that still say "only the leader" are not modified
Requirement: Capabilities (proposal) and every ADDED "Vice lead …" requirement.
Evidence: these approved requirements stay true word for word after the change, and they contradict it:
- `workout-library` "Library is leader-managed": "Only the leader SHALL create or change combos and lessons" (`openspec/specs/workout-library/spec.md:36`)
- `workout-assignment` "Only the leader assigns" (`:55`)
- `park-sessions` "Only the leader SHALL change the schedule" (`:10`)
- `challenges` "Only the leader SHALL create a challenge" (`:74`) and "Photo privacy": "readable only by their owner and the leader" (`:47`)
- `membership` invite codes: "Only the leader SHALL create codes" (`:21`)
- `training-calendar` level defaults (`:10`) and "Leader override" (`:31`); `daily-log` "Leader sees skips" (`:38`); `profile` "Leader member view" (`:45`)
- `notifications`: "one notification naming the leader" (`:18`)
- `app-shell` "Navigation": "The leader SHALL also see Giao bài" (`:10`)

Fix: move each "Vice lead …" requirement into the capability that owns the rule, as a MODIFIED block of the requirement above that keeps all its scenarios and adds the vice lead scenarios (for example `workout-assignment` › "Only the leader assigns" becomes "Only the leader and the vice lead assign"). Keep only appointing, at most one, the handover and the label in `membership`. List every touched capability under Modified Capabilities. Otherwise archiving leaves contradictory baseline specs.

### 2. fix-first: Q8 as written is not true to the code
Requirement: "Losing the vice lead role while the app is open", and its scenario "Saving after losing the role is rejected and keeps the draft".
Evidence: `useMe()` is `useQuery(['me'])` (`shared/useMe.ts:5`) with `staleTime: 30_000` and React Query's default `refetchOnWindowFocus` (`app/main.tsx:11`). The role is read again when the app comes back to the foreground, or when a screen mounts after 30 s (any tab switch). Then `App.tsx:67` drops the Giao bài tab and `AssignScreen.tsx:50` shows `Chỉ trưởng nhóm giao bài.` in place of the editor. So the draft does not stay "until the page reloads": it vanishes at the next role read, without a question.
Fix: the stakeholder re-answers Q8 with options that match the code (question Q8 below). Then write "next role read" (return to the app, tab switch or reload) in place of "reload", and give the exact texts.

### 3. fix-first: the rejection message is not observable
Scenarios: "Saving after losing the role is rejected and keeps the draft" ("a Vietnamese error is shown"), plus every "the request is rejected" scenario the UI reaches.
Evidence: `shared/labels.ts:53` maps `only the leader` to `Chỉ trưởng nhóm làm được việc này.`
Fix: name the exact text. Proposed default: `Chỉ trưởng nhóm hoặc phó nhóm làm được việc này.` for leader functions, and `Chỉ trưởng nhóm làm được việc này.` for appointing (default D1 below).

### 4. fix-first: appointing has no UI scenario (Q5)
Requirement: "Leader appoints the vice lead" (all its scenarios are database-level).
Evidence: the member detail view (`MembersPanel.tsx` `MemberDetailView`) has a level select and `Giao bài riêng`, and nothing for roles. `member_schedule_overview` does not return the role (`20261128001500...sql:2-4`), so today the list cannot show who the vice lead is.
Fix: add scenarios with exact texts for:
- the control, e.g. `Đặt làm phó nhóm` / `Thôi phó nhóm`;
- where the leader sees who the vice lead is (e.g. `Phó nhóm` next to the name in `Từng thành viên`);
- the message when a vice lead already exists (Q4a), e.g. `Nhóm đã có phó nhóm ({name}). Thôi phó nhóm trước.`;
- no confirmation, or a confirmation, before appointing;
- the control is absent on the leader's own row and absent for the vice lead (Q2a);
- the disabled state while it saves.

The SA designs the layout; the BR needs the words and the states.

### 5. fix-first: "opens Leo's profile" names a screen that does not show this data
Scenarios: "Vice lead sees a member's attendance", "Vice lead sees a member's recent skips", "Vice lead follows a member's privacy choice".
Evidence: other members' attendance and skips are shown only in Giao bài › `Từng thành viên` › member detail (`MembersPanel.tsx:163-178`), as `{done}/{planned} ngày · {rate}%` and `{day} · {exercise}: {reason}`. The Strength Score is not shown there at all.
Fix:
- WHEN Đông opens Leo in `Từng thành viên`.
- THEN `10/12 ngày · 83%`.
- Skips: `{dayLabel} · Squat: Đau gối`.
- Privacy: "no `Chỉ số cơ thể` section"; the Strength Score part becomes a database scenario ("`strength_score` returns nothing for Đông").

The current `profile` scenarios use "opens Đông's profile" too, so keep the wording consistent within the MODIFIED block of finding 1.

### 6. fix-first: copy that becomes false is neither changed nor declared unchanged
Evidence:
- `Challenges.tsx:164` `Ảnh chỉ bạn và trưởng nhóm xem được.` (false if Q6a)
- `NotificationSettings.tsx:58` `… khi trưởng nhóm giao hoặc sửa bài riêng cho bạn …`
- `AssignScreen.tsx:50` `Chỉ trưởng nhóm giao bài.`
- `TrialBar.tsx:20` ` (trưởng nhóm)` in the trial member picker (decided by name, `localApi.ts:27`)
- `supabase/functions/send-push/deliver.ts:29`: fallback sender `Trưởng nhóm`

Fix: give each one its new text or list it under Out of scope, as the proposal already does for the expired-code message and the cancel chip. Proposed defaults: D2 below.

### 7. fix-first: unhappy paths that follow from approved rules are missing
- **Appointed while the app is open:** Giao bài appears at the next role read (return to the app, tab switch after 30 s, or reload), not at once. Add a scenario.
- **Handover to someone other than the vice lead:** the vice lead stays vice lead (code: only the `leader` row is changed). Add a scenario under "Vice lead cannot hand over the leader role".
- **Appointing the person who is already vice lead, or returning someone who is not vice lead:** rejected or no change? Define it (default: rejected, no role changes).
- **Challenge grid:** "the leader included" (`challenges/spec.md:165`). Add "Vice lead who has not joined sees no grid", or reword the rule to "anyone who has not joined".
- **Two at once:** the leader and the vice lead save the same day's workout. The code deletes and inserts (`assign_workout`), so the last save wins with no warning. State it (default D3).
- **The vice lead changes the leader's level or training days:** the code allows it, as the leader can change his own (`set_level`, `leader_set_training_days` check only the group). State it (question Q10).

### 8. fix-first: app-shell scenarios need observable controls
Scenarios: "Vice lead sees the session controls", "Vice lead sees challenge creation and the cover control", "A member still sees no leader controls".
Evidence: the controls are `+ Thêm buổi` and the schedule settings (`SessionsScreen.tsx:31,34`), `Hủy buổi` / `Khôi phục` (`:134,154`), `+ Tạo challenge` (`Challenges.tsx:55`), `Thêm ảnh` / `Đổi ảnh` (`GroupScreen.tsx:79`), and cover deletion inside the cover's photo view (`PhotoParts.tsx:36`), not on Nhóm itself.
Fix: name these labels in THEN, and say "in the cover photo view" for removal.

### 9. note: storage policies are not reachable by the database tests
`20261128000900_supabase_only_storage_cron.sql` (challenge photos read) and `20261128001800_supabase_only_cover_removal.sql` (cover delete) are skipped by the PGlite harness (`supabase/tests/harness.ts:11`) and by trial mode (`localDb.ts:17`). "Vice lead removes the group cover" and "Vice lead sees commitment photos" are testable only at the RPC level (`group_photo_delete_target`, `challenge_participant_photos`, `photos_read`). The storage half will be a manual check `M<n>` on `calis-dev`.

### 10. note: one change point covers the whole list
All 30 sites go through `is_leader`. Widening `is_leader` (or adding a helper such as `is_lead_or_vice` and redefining `is_leader` through it) covers the table at once, and `hand_over_leader` does not use it. At most one vice lead fits a partial unique index like `memberships_one_leader`, which also settles two appointments made at the same moment. `member_schedule_overview` must return the role for finding 4.

### 11. note: operations
- The account the stakeholder wants as stand-in must first join the group with an invite code (Google sign-in, then code entry). With Q1a, Phi Le then appoints it in the app, so no database step is needed for it.
- The new migration must reach `calis-prod` before the `main` push that deploys the web (CLAUDE.md › Git).

### 12. note: self-assigned personal workouts
A vice lead who assigns himself a personal workout gets a notification naming himself. The leader does today too, so nothing changes.

## Open questions: Q1–Q9 kept, Q10 added

| Q | Keep? | Comment |
|---|---|---|
| Q1 | ask | keep; recommendation (a) |
| Q2 | confirm in one line | follows from Q1a |
| Q3 | ask | keep; also covers the copy defaults D2 |
| Q4 | ask | keep; add the message text (finding 4) |
| Q5 | confirm in one line | location only; the words go in the BR (finding 4) |
| Q6 | ask | keep: it widens an approved privacy decision |
| Q7 | confirm in one line | no change to that list |
| Q8 | **change** | the current options are not reachable (finding 2); rewritten below |
| Q9 | confirm in one line | keep (a) |
| Q10 | ask (new) | may the vice lead change the leader's level and days (finding 7) |

### Questions for the stakeholder (Vietnamese)

1. **Q1 · Phó nhóm › Ai chỉ định.** Ai đặt và bỏ vai trò phó nhóm?
   (a) Anh Phi Le làm trong app, ở màn Giao bài › Từng thành viên (khuyến nghị: anh Phi Le tự chọn người thay mình; chỉ việc chuyển trưởng nhóm là phải vào DB).
   (b) Chủ hệ thống làm trong DB, như việc chuyển trưởng nhóm: mỗi lần đổi phó nhóm phải nhờ người vào DB.

2. **Q6 · Phó nhóm › Ảnh cam kết challenge.** Hiện chỉ chủ ảnh và trưởng nhóm xem được ảnh trước/sau của challenge cam kết. Phó nhóm có được xem không?
   (a) Có, như trưởng nhóm (khuyến nghị, theo "các tính năng còn lại giống với lead"). Dòng chữ `Ảnh chỉ bạn và trưởng nhóm xem được.` đổi thành `Ảnh chỉ bạn, trưởng nhóm và phó nhóm xem được.`
   (b) Không: quy tắc riêng tư giữ nguyên, nhưng phó nhóm không chấm được ảnh cam kết khi anh Phi Le bận.

3. **Q8 · Phó nhóm › Bị bỏ vai trò khi đang soạn bài.** Phó nhóm đang soạn dở `Bài mới` thì anh Phi Le bỏ vai trò phó nhóm. App chỉ biết vai trò mới khi đọc lại vai trò: lúc quay lại app, đổi tab sau 30 giây, hoặc tải lại.
   (a) Bấm lưu thì bị từ chối với `Chỉ trưởng nhóm hoặc phó nhóm làm được việc này.`, bài vẫn nằm trên màn hình. Lần đọc lại vai trò kế tiếp thì tab Giao bài biến mất và bài soạn dở mất luôn, không hỏi (khuyến nghị: người đó không còn quyền lưu, nên giữ bài cũng không dùng được).
   (b) Như (a), nhưng trước khi tab biến mất app báo `Bạn không còn là phó nhóm. Bài đang soạn sẽ không được lưu.` và chờ bấm `Đã hiểu`: thêm một màn, thêm việc làm.
   (c) App kiểm tra vai trò mỗi lần mở Giao bài: thêm một lần gọi server mỗi lần mở tab.

4. **Q4 · Phó nhóm › Số lượng.** Một nhóm có mấy phó nhóm?
   (a) Tối đa một; đặt người thứ hai bị từ chối với `Nhóm đã có phó nhóm ({tên}). Thôi phó nhóm trước.` (khuyến nghị: không ai bị đổi vai trò bất ngờ).
   (b) Tối đa một; đặt người mới thì người cũ tự thôi.
   (c) Không giới hạn: nhiều người cùng giao bài, dễ ghi đè bài của nhau.

5. **Q10 · Phó nhóm › Sửa lịch và level của trưởng nhóm.** Ở `Từng thành viên`, phó nhóm có được đổi level và ngày tập của chính anh Phi Le không?
   (a) Có, như trưởng nhóm đang tự đổi cho mình (khuyến nghị: "giống với lead", không thêm luật).
   (b) Không: phó nhóm chỉ sửa được thành viên và chính mình; thêm một luật và một thông báo lỗi.

6. **Q3 · Phó nhóm › Tên vai trò trên giao diện.**
   (a) `Phó nhóm` (khuyến nghị): ở tab Tôi (`Phó nhóm · Nhóm {level}`), trên lối tắt Lịch, và `(phó nhóm)` trong bộ chọn thành viên của bản dùng thử.
   (b) `Vice lead`.
   (c) Một từ khác (anh/chị ghi rõ).

### Defaults to confirm in one line each (Vietnamese)

- **Q2:** Phó nhóm không tự đặt hay bỏ phó nhóm, kể cả chính mình. Đồng ý?
- **Q5:** Nút đặt/bỏ phó nhóm nằm ở trang chi tiết thành viên trong Giao bài › Từng thành viên. Đồng ý?
- **Q7:** Trong danh sách lịch thành viên, phó nhóm xếp theo ngày vào nhóm như thành viên, ngày tự chọn vẫn ghi là tự chọn. Đồng ý?
- **Q9:** Bản dùng thử không có sẵn phó nhóm; muốn xem thì đăng nhập vai Phi Le và đặt một người. Đồng ý?
- **D1:** Thông báo lỗi khi không có quyền: `Chỉ trưởng nhóm hoặc phó nhóm làm được việc này.`; riêng việc đặt phó nhóm: `Chỉ trưởng nhóm làm được việc này.` Đồng ý?
- **D2:** Đổi chữ: `Chỉ trưởng nhóm giao bài.` → `Chỉ trưởng nhóm và phó nhóm giao bài.`; phần thông báo trong Cài đặt `khi trưởng nhóm giao hoặc sửa bài riêng cho bạn` → `khi trưởng nhóm hoặc phó nhóm giao hoặc sửa bài riêng cho bạn`. Đồng ý?
- **D3:** Trưởng nhóm và phó nhóm cùng lưu bài cho một ngày thì bài lưu sau cùng được giữ, không cảnh báo (như hiện nay khi anh Phi Le dùng hai máy). Đồng ý?

## PO fixes (2026-12-23)

- **1. fixed:** each "Vice lead …" rule moved into its owning capability as a MODIFIED block that keeps every baseline scenario: `workout-library` (renamed "Library is managed by the leader and the vice lead"), `workout-assignment` (renamed "Only the leader and the vice lead assign"), `park-sessions` (Fixed weekly schedule, Extra sessions, Cancellation with a reason), `challenges` (Photo privacy, Creating challenges, Check-in grid is read-only and personal), `membership` (One leader per group, Invite codes, Levels), `training-calendar` (Default training days per level; "Leader override" renamed "Leader and vice lead override"), `daily-log` (renamed "Leader and vice lead see skips"), `profile` (renamed "Leader and vice lead member view"), `notifications` (Event notifications), `app-shell` (Navigation). The cover has no baseline requirement, so `community` gets an ADDED one. `membership` keeps only appointing, at most one, the handover and the label as ADDED. All listed under Modified Capabilities.
- **2. fixed:** Q8 rewritten with "next role read" (return to the app, tab switch after 30 s, reload); app-shell "Role changes while the app is open" carries recommended (a). `pending: Q8`
- **3. fixed:** exact texts per D1: `Chỉ trưởng nhóm hoặc phó nhóm làm được việc này.` for leader functions, `Chỉ trưởng nhóm làm được việc này.` for appointing (app-shell "Permission messages", membership "Appointing refused by the database shows the leader-only message"). D1 stated as an assumption in `proposal.md`.
- **4. fixed:** membership "Appointing in Từng thành viên": `Đặt làm phó nhóm` / `Thôi phó nhóm`, no confirm, disabled while saving, `Phó nhóm` after the name in the list, `Nhóm đã có phó nhóm (Đông). Thôi phó nhóm trước.`, hidden on the leader's own detail and for the vice lead. Impact notes `member_schedule_overview` must return the role. `pending: Q4, Q5`
- **5. fixed:** profile scenarios open the member in `Từng thành viên` and read `10/12 ngày · 83%` and `{that day} · Squat: Đau gối`; privacy is "no `Chỉ số cơ thể` section"; Strength Score is a database scenario (`strength_score` returns nothing).
- **6. fixed:** `AssignScreen.tsx:50` and `NotificationSettings.tsx:58` get D2 texts (scenarios in app-shell and notifications); `Challenges.tsx:164` and `:165` get Q6 texts (challenges "Join section names who sees the photos"); `TrialBar.tsx:20` gets ` (phó nhóm)` under Q3 (membership "Trial picker marks the vice lead"); `deliver.ts:29` fallback listed unchanged in Out of scope.
- **7. fixed:** added "Appointed while the app is open", "Handover to someone else keeps the vice lead", "Appointing the current vice lead again is rejected", "Returning someone who is not vice lead is rejected", "Vice lead who has not joined sees no grid", "Last save wins between leader and vice lead" (D3), "Vice lead changes the leader's level" and "Vice lead overrides the leader's days" (`pending: Q10`).
- **8. fixed:** app-shell scenarios name `+ Thêm buổi`, the schedule settings, `Hủy buổi`, `Khôi phục`, `+ Tạo challenge`, `Thêm ảnh` / `Đổi ảnh`, and `Gỡ ảnh bìa` in the cover photo view.
- Open questions Q1–Q10 each carry their recommended option in the BR: `pending: Q1` … `pending: Q10`.

## Recheck (SA, 2026-12-23)

**Verdict: ready** for GATE 1. Q1–Q10 and D1–D3 stay with the stakeholder; each is written into the BR with its recommended option and `pending: Q<n>`.

Checked: 26 requirements in 11 capability deltas, 120 scenarios. `openspec validate vice-lead --strict` passes. Scenario names are unique across the change.

### Each fix against the code

| # | Status | Evidence |
|---|---|---|
| 1 | fixed | Every baseline requirement that restricts an action to the leader now has a MODIFIED block: membership (One leader per group, Invite codes, Levels), workout-library, workout-assignment, park-sessions (Fixed weekly schedule, Extra sessions, Cancellation with a reason), challenges (Photo privacy, Creating challenges, Check-in grid), training-calendar (both), daily-log, profile, notifications, app-shell Navigation. A script check shows every MODIFIED block keeps all of its baseline scenarios by name (0 missing in 17 blocks). The five renames use `## RENAMED Requirements` FROM/TO, so archiving finds the baseline requirement. The cover had no baseline requirement; `community` ADDED is right. |
| 2 | fixed | "Role changes while the app is open" matches `useMe` (`staleTime` 30 s, refetch on focus; `main.tsx:11`) and `App.tsx:67` / `AssignScreen.tsx:50`: after the role read the hash stays `#assign`, so the screen shows the no-role text, as the scenario says. |
| 3 | fixed | Exact texts in app-shell "Permission messages" and membership "Appointing refused by the database…"; today `labels.ts:53` maps `only the leader`. |
| 4 | fixed | "Appointing in Từng thành viên" gives labels, the no-confirm behaviour, the disabled state, the `Phó nhóm` mark, the second-vice-lead message and where the button is hidden. Impact names the missing role column in `member_schedule_overview`. |
| 5 | fixed | `Chuyên cần 28 ngày` / `{done}/{planned} ngày · {rate}%`, `Bài bỏ qua gần đây` / `{dayLabel} · {exercise}: {reason}` and `Chỉ số cơ thể` match `MembersPanel.tsx:163-178`. `body_summary` returns no rows for a private member, so no section is shown. `strength_score` returns null for private (`community_profile.sql:234`). `attendance` and `member_skips` raise for a member (`:256`, `member_skips.sql:8`). |
| 6 | fixed | The texts quoted exist: `Challenges.tsx:164`, `:165` (`Ảnh trước · chỉ bạn và anh Phi Le xem`), `NotificationSettings.tsx:58` (shown when notifications are off, as the scenario's GIVEN says), `TrialBar.tsx:20`. `deliver.ts:29` is listed as unchanged in Out of scope. |
| 7 | fixed | Handover to someone else: `hand_over_leader` changes only the `leader` row and the new leader's row, so the vice lead stays (true). Handover to the vice lead upserts that row to `leader` (true). Last save wins: `assign_workout` deletes and inserts with no version check (true; the client's "Replacing a workout is deliberate" check reads its own plan data, so it does not warn). Q10: `set_level` and `leader_set_training_days` check only the group (true). |
| 8 | fixed | `+ Thêm buổi` (`SessionsScreen.tsx:31`), `Hủy buổi` / `Khôi phục` (`:154`, `:134`), `+ Tạo challenge` (`Challenges.tsx:55`), `Thêm ảnh` / `Đổi ảnh` (`GroupScreen.tsx:79`), `Gỡ ảnh bìa` then `Xác nhận xóa` (`PhotoParts.tsx:40`), `Xóa bài` (`AssignScreen.tsx:423`), `Tự chọn` (`MembersPanel.tsx:101`). The invite card is in `MembersPanel.tsx`, so `Mời thành viên mới` in `Từng thành viên` is right. |

### Remaining points (none blocks the gate)

13. **note:** Some baseline requirements name "the leader" as the actor without restricting the action to the leader: challenges "Consistency challenge target" ("The leader SHALL give every new consistency challenge a target"), membership "Joining with a code" ("until it expires or the leader creates a new one"), membership "Sign-out with unsaved work asks first", workout-assignment editor requirements, ios-app "Unsaved workout on the iOS app". The behaviour is covered: `create_challenge` enforces the target for any caller, "Invite codes" says any new code invalidates the old one, and app-shell "Vice lead sees the leader's controls" says the vice lead's draft is kept and asked about as the leader's. The PO may reword "Consistency challenge target" to "Every new consistency challenge SHALL have…" in passing; it is not needed for the gate.
14. **note (design):** After the role read in Q8a, the draft must also leave the query cache (`shared/keptWork.ts`). Otherwise signing out still asks `Bỏ thay đổi?` about a draft that can no longer be seen.
15. **note (design):** D1 needs two different database messages: the leader-function refusal and the appoint refusal. Today both would be `only the leader can do this` (`labels.ts:53`). The trial picker today marks the leader by name (`localApi.ts:27`); `(phó nhóm)` needs the role.
16. **note (test):** The storage halves of "Vice lead removes the group cover" and "Vice lead sees commitment photos" remain a manual check on `calis-dev` (note 9); the proposal now says so.

## GATE 1 answers (stakeholder, 2026-12-23; BR approved: "Duyệt")

- Q1: the leader in the app (recommended). No scenario change.
- Q2: confirmed (recommended).
- Q3: **`Vice lead`** (not recommended). Every `Phó nhóm` / `phó nhóm` in the deltas became `Vice lead` / `vice lead`, including D1, D2, Q6 and the button labels `Đặt làm vice lead` / `Thôi vice lead`.
- Q4: **no limit** (not recommended). Removed requirement "At most one vice lead", the scenarios "A second vice lead is rejected", "A new vice lead after returning the old one" and "Second vice lead shows a message", and the message `Nhóm đã có phó nhóm ({tên}). Thôi phó nhóm trước.`. Added "Several vice leads at once"; moved "Group without a vice lead" under "Leader appoints the vice lead"; "Leader sees who the vice leads are" and the handover scenario now cover several vice leads.
- Q5: confirmed (recommended).
- Q6: yes (recommended), with `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.`
- Q7: confirmed (recommended).
- Q8: (a) (recommended). No scenario change beyond the label.
- Q9: confirmed (recommended).
- Q10: **no** (not recommended). "Vice lead changes the leader's level" became "Vice lead cannot change the leader's level"; "Vice lead overrides the leader's days" became "Vice lead cannot change the leader's days" (both rejected with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`); added "Leader still changes his own level" and "Leader still overrides his own days".
- D1, D2, D3: confirmed, with "vice lead" in the texts.

## GATE 1 approval (2026-12-23)

The stakeholder approved the BR ("Duyệt BR") on 2026-12-23 with the answers above: Q3 `Vice lead`, Q4 no limit, Q10 no. The Q10 refusal text, chosen by the stakeholder, is `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`. It now appears in membership "Vice lead cannot change the leader's level", training-calendar "Vice lead cannot change the leader's days" and the proposal's answer table. No other text changed.
