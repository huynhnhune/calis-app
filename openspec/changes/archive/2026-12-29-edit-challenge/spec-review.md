# Spec review: edit-challenge (edit and delete parts)

Reviewer: SA, job R, 2026-12-29. Scope: `proposal.md` and `specs/challenges/spec.md` as written before the stakeholder added "Huỷ challenge". The cancel part is reviewed separately once the PO has written it. The facts it must respect are listed under N6.

Code read: `supabase/migrations/20261128000200_park_sessions.sql`, `000700_challenges.sql`, `000900_supabase_only_storage_cron.sql`, `001600_photo_feed.sql`, `001700_prototype_workflows.sql`, `002200_challenge_checkin_grid.sql`, `002400_vice_lead.sql`; `apps/web/src/features/community/Challenges.tsx`, `GroupScreen.tsx`; `apps/web/src/shared/api/{types,supabaseApi}.ts`, `shared/api/local/{localApi,seed}.ts`, `shared/labels.ts`, `shared/keptWork.ts`, `shared/ui/ConfirmDialog.tsx`; `knowledge/decisions/vice-lead.md`.

Verdict: **fix-first**. The rules match the stakeholder's words. Three facts in the code change what some scenarios promise: whole-form saves revert another editor's fields (item 3), the before photo stays readable by the leader and the vice lead (item 2), and a join can race a type change (item 4).

## Fix-first (PO, no stakeholder needed)

1. **fix-first · Saving after the challenge changed / "Name-only save after the start is kept" · check order and what "changed" means.**
   Evidence: the form carries no `exerciseId`, because `Challenge` has none (`types.ts:120-146`). The client turns empty texts into null (`supabaseApi.ts:226-228`). `create_challenge` fills `min_rate` 0.75 for commit and null otherwise (`002200:37`).
   If the form sends every field, a running progress challenge such as "Treo xà lâu hơn" would send `exercise_id` null. Its name-only save would then be refused as a locked change.
   - **Rule to write into the requirement:** a field sent with its saved value is not a change. The database compares each field it receives with the stored row, after the create normalisation (empty text to null, numbers as numbers). Fields not sent are unchanged.
   - **Check order (confirmed, with two additions):**
     1. role (`require_leader`, 42501, already mapped to `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`, `labels.ts:54`);
     2. the challenge exists in the group, read with a row lock (P0002 `challenge not found`, `000700:72`, becomes `Challenge này không còn nữa.`);
     3. ended (`app_today() > stored end_day`);
     4. started (`app_today() >= stored start_day`) with a field other than name, description or reward changed;
     5. type changed while a member with `left_at is null` exists;
     6. start day changed to before today;
     7. checks on the row as it would be after the merge: name not blank, end not before start, consistency target a whole number above 0, minimum rate in (0, 1], with commit given 0.75 when none is sent and min_rate cleared when the type is not commit.

     The state is always judged on the **stored** dates, not the new ones. That is why "Moving the start to today" is allowed: the challenge is still upcoming when it saves.
   - **Add:** a scenario and a text for an empty name. Today the table check raises a raw 23514 (`000700:8`). Proposed: form `Lưu thay đổi` disabled; database `Challenge cần có tên.`
   - Delete order: role, then exists (`Challenge này không còn nữa.`), then started or ended (`Chỉ xóa được challenge chưa bắt đầu.`).
   - **Fixed (PO, 2026-12-29):** new requirement "Only changed fields count" (only changed fields are sent; a field sent with its saved value or not sent is unchanged; state judged on the stored dates; blank name `Challenge cần có tên.`) with scenarios "Name-only save on a running progress challenge", "Unchanged locked field sent with its saved value", "Form refuses a blank name", "Database refuses a blank name". Check order and delete order copied into proposal.md Impact.

2. **fix-first · Deleting an upcoming challenge / "Deleting a commit challenge keeps before photos private" · the THEN is not true as written.**
   Once the challenge row is gone:
   - the `photos` row stays (only `challenge_members.before_photo` pointed at it, `000700:31`);
   - `photos_read` still lets the owner and anyone passing `is_leader` read it (`000200:67-70`), and since `002400:11-14` that includes the vice lead;
   - storage lets the owner and the leader or vice lead read the file (`000900:18-20`).

   Nothing shows it:
   - the album reads only kinds `album` and `session` (`supabaseApi.ts:255-256`, trial `album()`);
   - the feed trigger fires only for `album` and `session` (`001600:8-10`);
   - `challenge_participant_photos` joins the deleted challenge (`001700:73-83`);
   - Leo's own `myBeforePhoto` comes from `challenge_members` (`supabaseApi.ts:214`).

   Leo can never see or delete it from the app. The `photos` row has `photos_delete_own`, but the bucket has no delete policy (`000900:17-23`) and there is no screen for it.
   Rewrite the THEN as: "the photo is not deleted; Leo, the leader and the vice lead can still read it through the database; no other member can; no screen shows it (album, feed, challenge page)". Then confirm Q2 below with these facts.
   - **Fixed (PO, 2026-12-29):** the THEN of "Deleting a commit challenge keeps before photos private" now reads as written above; Q2 carries these facts.

3. **fix-first · "Last save wins between two editors" · whole-form saves silently revert the other editor's fields.**
   The scenario only shows both editors changing the same field. With the full form sent:
   - Đông saves a new reward;
   - Phi Le, whose form was opened earlier, saves a name change;
   - Phi Le's save writes the old reward back, with no warning.

   D3 of `vice-lead.md:29` was approved for workouts, where a save replaces the whole workout. Add the scenario for different fields, whatever Q3's answer is (see question 2).
   - **Fixed (PO, 2026-12-29):** added "Two editors change different fields" (Phi Le's name and Đông's reward both kept, per Q3 (a)); the requirement says the last save wins per field.

4. **fix-first · Saving after the challenge changed · add the member's side of a delete.**
   - Leo has "… – Không bỏ buổi" open and the challenge is deleted. When he taps `Tham gia challenge`, today's `join_challenge` raises P0002 `challenge not found` (`001700:114`), which `errorText` shows in English.
     Add: "Member joins a deleted challenge": THEN `Challenge này không còn nữa.` is shown, and Leo is not a participant of any challenge by that name.
   - When the list refreshes, an open challenge that is gone silently falls back to the list (`Challenges.tsx:40`; the deep link `#group/challenge/<id>` behaves the same, `GroupScreen.tsx:23-27`). Proposed default: keep that, and state it in a scenario ("Leo's open page of a deleted challenge shows the challenge list").
   - **Fixed (PO, 2026-12-29):** added "Member joins a deleted challenge" and "Open page of a deleted challenge shows the list"; proposal Impact asks `join_challenge` to map P0002.

5. **fix-first · seed names in UI and e2e scenarios.** The trial seed names are `${monthName} – Không bỏ buổi` and `${monthName} – Squat 3.000` (`seed.ts:126-136`).
   - Database scenarios may use "Không bỏ buổi" as a fixture name.
   - Component and e2e scenarios should say "the upcoming seeded challenge '… – Không bỏ buổi'" so the test name and the visible text agree.
   - No seeded upcoming challenge has nobody joined. "Delete confirmation with nobody joined" and "Change every field before anyone joins" are therefore component (fake API) or database tests, not e2e. Say so, or add a seed challenge.
   - **Fixed (PO, 2026-12-29):** UI scenarios name "… – Không bỏ buổi" and "… – Squat 3.000" (the seeded ones say "the upcoming seeded challenge"); database scenarios keep the fixture name; proposal Impact lists the three scenarios that are component or database tests, not e2e.

6. **fix-first · "Leader opens the edit form with saved values".** Add one total or progress challenge to the scenario, so the saved exercise and `Mục tiêu cả nhóm` are covered too. The values the form needs (`exerciseId`) are not read today (item 1).
   - **Fixed (PO, 2026-12-29):** added "Edit form shows the exercise and the team target" (an upcoming total challenge with Squat, 500, 3000).

## Questions for the stakeholder (Vietnamese)

1. **Q2 · Ảnh "trước" khi xoá challenge cam kết** — answered 2026-12-29: (a) "Giữ ảnh, không hiện" (scenario "Deleting a commit challenge keeps before photos private").
   Sự thật từ code: sau khi xoá, không màn hình nào hiện ảnh nữa, kể cả với chính người chụp, nhưng trưởng nhóm và vice lead vẫn đọc được ảnh qua hệ thống, và người chụp không có cách nào tự xoá file.
   - (a) **Đề xuất:** giữ ảnh như PO đề xuất. Không mất gì nếu xoá nhầm, nhưng ảnh nằm lại mãi, không ai quản lý.
   - (b) Xoá luôn ảnh cùng challenge. Cần thêm một quyền xoá file cho trưởng nhóm và vice lead trên Supabase, và một bước kiểm tra tay trên bản thật.
   - (c) Xoá bản ghi ảnh trong cơ sở dữ liệu, file vẫn nằm trong kho nhưng không còn đường dẫn nào trỏ tới.

   Với (a), kịch bản chỉ cần sửa câu chữ như mục 2. Với (b) và (c), thêm một bước dọn ảnh và kiểm tra.

2. **Q3 · Hai người cùng sửa một challenge** — answered 2026-12-29: (b) "Từ chối người lưu sau". Scenarios revised: new requirement "Edited by someone else since the form opened" (second save refused for the same or a different field; reopening shows the new version; member activity does not block; own re-save and retry work; cancelled checked first) and "Delete and cancel do not check for edits" (scenario "Last save wins between two editors").
   Nếu form gửi toàn bộ các ô, người lưu sau sẽ âm thầm đưa các ô người kia vừa sửa về giá trị cũ.
   - (a) **Đề xuất:** chỉ gửi những ô mình đã đổi, người lưu sau thắng trên từng ô. Đông sửa phần thưởng, anh Phi Le sửa tên, cả hai đều được giữ. Không có cảnh báo.
   - (b) Từ chối lần lưu sau nếu challenge vừa bị người khác sửa, kèm câu "Challenge vừa được người khác sửa. Mở lại để xem bản mới." Thêm một cột và một thông báo.
   - (c) Người lưu sau ghi đè toàn bộ, kể cả các ô mình không đụng tới.

   Kịch bản thêm "two editors change different fields" với kết quả tương ứng.

## Assumptions to confirm (Vietnamese, one line each)

PO, 2026-12-29: these are proposed defaults Q1, Q4, Q5, Q6, Q7 and Q9 in proposal.md, confirmed together at the gate.

- Q1: Sửa hoặc xoá challenge không gửi thông báo cho ai (giống xoá bài tập hiện nay). Đồng ý?
- Q4: Đang sửa mà bấm "Hủy", quay lại danh sách, đổi tab hoặc tải lại trang thì mất phần đang sửa (giống form tạo). Đồng ý?
- Q5: Ngày bắt đầu mới không được trước hôm nay; chọn hôm nay thì challenge bắt đầu ngay. Đồng ý?
- Q6: "Người đã tham gia" là người đang tham gia, không tính người đã rời (đúng số "x tham gia" trên danh sách). Đồng ý?
- Q7: Duyệt các câu chữ tiếng Việt mới trong spec, thêm câu "Challenge cần có tên." cho tên để trống.
- Trước ngày bắt đầu, khi đã có người tham gia, vẫn đổi được tỉ lệ tối thiểu, hình phạt, mục tiêu và ngày (chỉ khoá loại). Người đã tham gia không được báo. Đúng ý anh?

## Notes for the design

- **N1 · Join racing a delete or a type change.** `join_challenge` reads the challenge without a lock (`001700:114`).
  - A plain `update challenges` takes FOR NO KEY UPDATE, which does not conflict with the FOR KEY SHARE lock that a join's foreign-key insert takes. So a type change can commit between the join's photo check and its insert. Example: consistency changed to commit gives a commit participant without a before photo.
  - Delete takes FOR UPDATE. If the join inserts first, the delete waits and removes the new member too; the confirmation count is then one short, which is acceptable. If the delete commits first, the join gets P0002, or a raw FK error 23503 if it had already read the row.
  - Design: edit and delete lock the row with `select … for update`. A new `join_challenge` version takes `for share` on the challenge before its checks, and both errors map to `Challenge này không còn nữa.`
  - PGlite has one connection, so the order of calls gets a test and true concurrency is a manual check (M).
- **N2 · Moving the start day shifts nothing already recorded.**
  - Before the start, the real paths record no entries (`log_challenge` refuses, `001700:157`), so there is no baseline (set in `log_challenge`, `001700:164`) and no `challenge_rank` event (`001700:172`).
  - `joined_at` is not used in any calculation. Progress, ranking and the day grid are computed live from the dates (`000700:129-146`, `001700:125-147`, `002200:3-24`).
  - The trial seed gives the upcoming challenge members only (`seed.ts:185`).
  - Existing quirk: the after photo opens at `end_day - 2` whatever the start (`000700:93`), so an upcoming commit challenge ending within two days opens it before the start. Create allows the same today; not this change.
- **N3 · Old clients.** An installed build reads named columns (`supabaseApi.ts:197-198`). Adding columns is safe; renaming or dropping is not. On a deleted challenge, an old build's join, log or leave shows the raw `challenge not found`. Edited values show after refetch.
- **N4** · Invariants: the edit, the join and the delete write the same challenge, so the EA lists `I<n>` items, for example "a commit participant always has a before photo" and "a started challenge's locked fields never change". Each gets a seeded-loop test.
- **N5** · `ChallengeForm` (`Challenges.tsx:236-306`) can be reused, with the running mode showing three fields. `ConfirmDialog` supports `confirmLabel="Xác nhận xóa"` and `cancelLabel="Thôi"`.
- **N6 · For the cancel part (to review when written).** A cancelled state is a stored fact, for example a `cancelled_on date` column (additive). It must reach:
  - `join_challenge` (`001700:112-123`) and `leave_challenge` (`001700:62-71`);
  - `log_challenge` (`001700:149-174`) and `set_after_photo` (`000700:89-101`);
  - `commit_progress`: `penalised`, `possible`, `days_left` (`000700:129-146`);
  - `challenge_days` (`002200:3-24`) and `challenge_ranking`, whose `pct` divides by days up to `least(today, end_day)` (`001700:140`);
  - both client reads (`supabaseApi.ts:194-216`, `localApi.ts:164-188`), which select explicit columns and work out the status from the dates only (`Challenges.tsx:26,100-101`);
  - edit and delete, which a cancelled challenge must refuse.

  The current and the installed clients both show the ended text from `p.passed` (`Challenges.tsx:146`), not from `penalised`. "No penalty" cannot reach an old build through `commit_progress`: after the end day it would show `Chưa đạt. Hình phạt: …`. Before the end it would keep the `Check-in hôm nay` button, and the database refuses the check-in with an error that build shows as `Challenge chưa bắt đầu hoặc đã kết thúc.` (`labels.ts:60`).
  - Moving `end_day` to the cancel day would make old builds show it as ended, but it rewrites history and still shows the penalty.
  - The BR must say what an old build may show, or accept it until the build is updated.

# Spec review, part 2: cancelling a running challenge

Scope: requirements "Cancelling a running challenge" through "Older app and a cancelled challenge", and MODIFIED "Result and penalty" (7 requirements, 27 scenarios). Proposal Q1 and Q8.

Verdict: **fix-first**. The rules follow the stakeholder's words ("Huỷ challenge", giữ lại dữ liệu và không tính phạt).

## Fix-first (PO)

C1. **fix-first · every cancel refusal · one database message that maps in both apps.**
   The new refusal must contain `not running`. That is the substring an older app maps to `Challenge chưa bắt đầu hoặc đã kết thúc.` (`labels.ts:60`).
   - Example message: `this challenge was cancelled and is not running`.
   - The new app's `errorText` must test for `cancelled` **before** its `not running` line, or it would show the older text too.
   - The message must not contain an earlier key in the old mapper (`reason`, `before photo`, `only the leader`, `expired`; `labels.ts:47-59`).
   - Add leaving and the after photo to "Older app and a cancelled challenge". The older app still shows `Rời challenge` for a non-commit challenge (`Challenges.tsx:160`) and the after-photo button (`:185`), and both get the same mapped text.
   - **Fixed (PO, 2026-12-29):** New `errorText` order and the single message rule in proposal Impact; "Older app and a cancelled challenge" now covers leave and after photo, with scenarios "Older app leave on a cancelled challenge" and "Older app after photo on a cancelled challenge".

C2. **fix-first · check order when two locks apply.** A cancelled challenge can also be past its end day.
   - State that "cancelled" is checked first, right after role and existence, in edit, delete, cancel, join, leave, log and the after photo.
   - "Database refuses deleting a cancelled challenge" and "Cancelling twice" already assume this order.
   - Without it, a cancelled challenge whose end day has passed would answer `Challenge đã kết thúc nên không sửa được nữa.` instead of the cancelled text.
   - **Fixed (PO, 2026-12-29):** New requirement "Cancelled is checked first" with scenario "Cancelled challenge past its end day gives the cancelled text"; order also in proposal Impact.

C3. **fix-first · "Cancelled challenge keeps its data" · ranking percentages drift after the cancel.**
   `challenge_ranking` divides commit and consistency counts by `least(app_today(), end_day) - start_day + 1` (`001700:140`). After a cancel the count stops, but the divisor keeps growing every day until the original end day, so every percentage falls daily. The same holds for `commit_progress`'s `elapsed` and `rate` (`000700:140-144`).
   - Add a requirement sentence and a scenario: "Ranking stops at the cancel day". For example: Nhật checked in on days 1 and 2, the challenge was cancelled on day 3, and 10 days later his share still reads 67% (2 of 3 days).
   - The design will freeze the divisor at the cancel day.
   - **Fixed (PO, 2026-12-29):** New requirement and scenario "Ranking stops at the cancel day" (67%, 2 of 3 days).

C4. **fix-first · "Cancelled challenge in the list and on its page" · the line `còn 0 ngày` and the pill.**
   Today the pill is `passed ? 'Đã đạt yêu cầu' : possible ? 'Đang thực hiện' : 'Không thể đạt…'` (`Challenges.tsx:138`), and the line is `{done}/{need} ngày cần đạt · còn {daysLeft} ngày` (`:142`).
   - With `days_left = 0`, `possible` becomes false for most participants, so the client must replace the pill and the line `Không còn đủ ngày để đạt mức tối thiểu. Hình phạt: …` (`:147`). The scenario already forbids `Hình phạt`, so it catches this.
   - Add the case of a participant who had already reached the minimum before the cancel (passed = true). Proposed: the pill still reads `Đã hủy` and no `Đã đạt yêu cầu` is shown, since the requirement says `Đã hủy` appears once.
   - The list row draws a progress bar only for `live` (`Challenges.tsx:79`). The client status must check "cancelled" before the dates (`:26`).
   - **Fixed (PO, 2026-12-29):** Scenario "Participant who had reached the minimum before the cancel" (pill `Đã hủy`, no `Đã đạt yêu cầu`); the fold scenario adds "no progress bar"; client order in proposal Impact.

C5. **fix-first · "Cancelling twice" · `by Đông` is not observable.** No screen shows who cancelled.
   Either keep it as a database observable ("the cancel day and the canceller stay as the first cancel set them", which means the design stores both), or drop "by Đông".
   Recommended: keep it. Store the cancel day and who cancelled (snapshot history).
   - **Fixed (PO, 2026-12-29):** Kept as a database observable: "Cancelling twice" now ends "in the database the cancel day and the canceller stay as Đông's cancel set them".

C6. **fix-first · "Grid and ranking stay after cancelling" · the cancel-day cell.** Cancelled on day 3 with no check-in: cell 3 reads `không check-in` (no today cell), which the scenario implies.
   Also state that a check-in made earlier on the cancel day reads `đã check-in`, not `hôm nay, đã check-in` ("Check-in before the cancel is kept" says so; keep the wording consistent with `CheckinGrid.tsx:4-8`).
   - **Fixed (PO, 2026-12-29):** "Cancelled challenge keeps its data" states the cancel-day cell (`không check-in`, or `đã check-in` for a check-in made that day); the grid scenario names cell 3.

## Ask (Vietnamese)

Q-C1. **Ô ngày sau ngày huỷ trên lưới check-in** — answered 2026-12-29: (a) `không check-in` (scenario "Grid and ranking stay after cancelling").
   Challenge 30 ngày bị huỷ ngày 3: các ô ngày 4–30 hiện thế nào?
   - (a) **Đề xuất:** hiện `không check-in` như challenge đã kết thúc. App cũ cũng hiện đúng vì không thêm trạng thái mới.
   - (b) Lưới chỉ còn đến ngày huỷ (3 ô). Gọn hơn, nhưng số ô khác với "x/23 ngày cần đạt".
   - (c) Một kiểu ô mới "đã huỷ", màu trung tính. Rõ nhất, nhưng app cũ trên iPhone sẽ vẽ ô đó sai (không có nhãn) cho tới khi cập nhật.

   Ảnh hưởng: (a) giữ nguyên kịch bản; (b) đổi "30 cells" thành số ngày tới ngày huỷ; (c) thêm một nhãn và một kiểm tra tay trên bản iOS cũ.

## Assumptions to confirm (Vietnamese)

PO, 2026-12-29: listed as proposed defaults in proposal.md (Q8 included), confirmed together.

- Q8: Challenge cam kết đã huỷ không nhận ảnh "sau" nữa, kể cả trong 3 ngày cuối ban đầu.
- Q1: Huỷ challenge không gửi thông báo cho ai.
- Người đã đạt mức tối thiểu trước khi huỷ cũng chỉ thấy "Đã hủy", không thấy "Đã đạt yêu cầu".
- Phần trăm trên bảng xếp hạng dừng ở ngày huỷ, không giảm dần theo những ngày sau đó.

## Notes for the design (cancel)

- CN1 · **Where the state lives.** Store a fact: `cancelled_on date` and `cancelled_by uuid`, both additive, so older clients ignore them. It must not be derived from dates, so a cancel stays a cancel after the original end day. `end_day` is never rewritten.
  - Reached by: `join_challenge`, `leave_challenge`, `log_challenge`, `set_after_photo`, the new edit, delete and cancel (all take the row lock of N1), `commit_progress`, `challenge_days` and `challenge_ranking`.
  - `commit_progress`: `penalised` false, `days_left` 0, `elapsed` capped at the cancel day.
  - `challenge_days`: `t` capped at the day before the cancel, only existing state values.
  - `challenge_ranking`: divisor capped at the cancel day.
  - Both client reads gain the field.
  - `challenge_participant_photos` needs no change.
- CN2 · **Older app, option worth weighing in the EA.** An older build hides the whole progress block of a commit challenge when `commit_progress` returns no row: `if (p) progress = …` (`supabaseApi.ts:207-208`), then `c.joined && (commit ? p : …)` (`Challenges.tsx:136`). That block holds the pill, the penalty lines and `Check-in hôm nay` (`:138-151`).
  - Returning no row for a cancelled challenge would keep every penalty text off older builds, which "Older app" today accepts as a manual check.
  - The new app would then read its commit line through a new function.
  - Consistency challenges in older builds still show the block and the check-in button; the database refusal covers them (C1).
- CN3 · **Seed.** No seeded challenge is cancelled. E2e can cancel `Core 30 ngày` through the real path. "No penalty after the original end day" is a database test with `app.today`. The prototype mirrors the cancelled look.

## GATE 1 (2026-12-29)

Stakeholder: "Duyệt". Q2 (a), Q3 (b), Q-C1 (a); every proposed default and assumption above accepted (Q1, Q4, Q5, Q6, Q7, Q8, Q9, passed participant sees only `Đã hủy`, ranking stops at the cancel day, older iPhone builds accepted until a new build). Recorded by the PO.
