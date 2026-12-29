## Why

The stakeholder (2026-12-29): "ủa, tạo challenge mà không có edit challenge hả" (wait, we can create a challenge but not edit it?).

Asked how far editing should go, he chose "Sửa + xoá trước", described to him as: "Khoảng 3 thẻ việc. Sửa và xoá khi chưa bắt đầu; đang chạy chỉ sửa tên, mô tả, phần thưởng. Chưa dừng sớm được." (About three cards. Edit and delete before the start; while running, only the name, description and reward. No early stop yet.)

Asked whether the end day may change while a challenge runs, he chose "Không cho đổi" (do not allow it).

Asked "Có cần huỷ giữa chừng không? Nếu có, tôi đề xuất "Huỷ challenge", giữ lại dữ liệu và không tính phạt. Xoá hẳn sẽ mất toàn bộ check-in.", he answered (2026-12-29): ""Huỷ challenge", giữ lại dữ liệu và không tính phạt" (cancel the challenge, keep the data, no penalty). This replaces "Chưa dừng sớm được": cancelling a running challenge is in this change.

Told to him with those choices: the leader and the vice lead have this right; before the start, once someone has joined, the type is locked; an ended challenge is fully locked.

Today a challenge can only be created (`create_challenge`, migration `20261128002200_challenge_checkin_grid.sql`). The table `challenges` has a read policy only, and `openspec/specs/challenges/spec.md` has no editing or deleting rule. A typo in a name or a wrong date stays for good.

## What Changes

- The leader and the vice lead get `Sửa challenge` on a challenge page that has not ended. The form opens with the challenge's current values.
- **Upcoming** (today, Asia/Ho_Chi_Minh, is before the start day): every field the create form has may change, with the create form's checks. Once someone has joined, the type is locked. A new start day may not be before today (proposed default, Q5).
- **Running** (start day to end day): only the name, the description and the reward may change. The dates (the end day included, as the stakeholder chose), the type, the minimum rate, the penalty, the targets, the lesson and the exercise are locked.
- **Ended** (after the end day): nothing changes; no edit or delete control is shown.
- The leader and the vice lead get `Xóa challenge` on an upcoming challenge. A confirmation says how many participants lose their registration. Deleting removes the challenge and its registrations for everyone.
- Every rule is checked by the database at save time, not only by the form (proposed default). The state follows the server's Vietnam day (`app_today()`), so a challenge that starts, ends or is deleted while the form is open is judged on the day of the save.
- The leader and the vice lead get `Hủy challenge` on a running challenge (stakeholder, 2026-12-29). After a confirmation that says the data is kept, nobody is penalised and it cannot be undone, the challenge is cancelled: participants, check-ins, logged values and photos stay readable; nobody is penalised, even after the original end day. Everything else about cancelling is a proposed default:
  - a cancelled challenge is frozen: no join, check-in, logged value, leaving, after photo (Q8), edit, delete or second cancel;
  - it is listed in the `Đã kết thúc (n)` fold with the pill `Đã hủy`; its page says `Đã hủy` once and `Dữ liệu được giữ lại, không ai bị phạt.`, with no `Không thể đạt`, `Chưa đạt` or `Hình phạt` text; its grid reads like an ended one;
  - an iPhone build installed before this change works out the status from the dates only: it keeps `Check-in hôm nay`, which the database refuses (that build shows `Challenge chưa bắt đầu hoặc đã kết thúc.`), and after the original end day it may show `Chưa đạt. Hình phạt: …`. Recommended: accept this and ship a new build, since only the web app and new builds know the cancelled state. The web app and new builds never show a penalty for a cancelled challenge.
- A save sends only the fields the editor changed; a field sent with its saved value is not a change. A save is refused with `Challenge vừa được người khác sửa. Mở lại để xem bản mới.` if anyone saved an edit since the form was opened (Q3 (b)); joins, leaves and check-ins do not count. Delete and cancel do not check for edits (proposed default, after GATE 1). A blank name is refused with `Challenge cần có tên.`
- A refused save or delete keeps the form and its input, and names the reason in Vietnamese. A member who joins a challenge deleted meanwhile sees `Challenge này không còn nữa.`

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `challenges`: new requirements for who may edit, delete or cancel, what each state allows, deleting and cancelling with a confirmation, the frozen cancelled state and how it shows, saving after the state changed or with two editors, unsaved edits, an older app, and no notification. "Result and penalty" is MODIFIED: a cancelled challenge penalises nobody. "Creating challenges" is unchanged.

## Impact

- Database (new migration): a way to update and to delete a challenge, open to `is_leader` (leader or vice lead), refusing by state and by the rules below. Deleting removes `challenge_members` by the existing `on delete cascade`; an upcoming challenge has no `challenge_entries` and no `challenge_rank` feed events, since `log_challenge` refuses before the start. The SA decides the form (RPCs, policies). Order of checks (SA review, item 1), always on the stored dates: (1) role; (2) the challenge exists in the group, read with a row lock (`Challenge này không còn nữa.`); (3) ended; (3a) cancelled; (3b) edited by someone else since the form opened (Q3); (4) started with a field other than name, description or reward changed; (5) type changed while someone is joined; (6) start day changed to before today; (7) checks on the merged row (name not blank, end not before start, consistency target, minimum rate). Delete: role, exists, then started or ended (`Chỉ xóa được challenge chưa bắt đầu.`). `join_challenge` must map a missing challenge to `Challenge này không còn nữa.` (SA note N1).
- Cancelling (new migration): the challenge records that it was cancelled (the SA picks the column, for example a cancel day); `join_challenge`, `log_challenge`, `leave_challenge`, `set_after_photo`, the new edit and delete refuse a cancelled challenge; `commit_progress` returns no penalty and no days left for it; `challenge_days` has no today or upcoming cell for it. Every cancel refusal is one database message containing `not running` (for example `this challenge was cancelled and is not running`) and none of the earlier keys of the old mapper (`reason`, `before photo`, `only the leader`, `expired`), so an older app's `errorText` (`labels.ts:60`) shows `Challenge chưa bắt đầu hoặc đã kết thúc.`; the new `errorText` tests `cancelled` before `not running` (SA C1). "Cancelled" is checked right after role and existence, before any date rule (C2). The cancel day and the canceller are stored (C5); ranking and commitment rate stop counting at the cancel day (C3); the client works out "cancelled" before the dates (C4). An older app may still list the cancelled challenge as running and, after the original end day, print its own penalty line from the dates: manual check M-cancel-old-app on an iOS build made before this change.
- Web: `apps/web/src/features/community/Challenges.tsx` (`ChallengeCard` gains the controls; `ChallengeForm` is reused or a sibling is added), `shared/api` (both the Supabase and the trial API), `shared/labels.ts` (`errorText` gains the new messages).
- Prototype: a `[proto]` FB mirrors the edit form and the delete confirmation. No seed change is needed: the trial seed already has an upcoming challenge with seven participants (`… – Không bỏ buổi`, starts in 7 days), running ones (`Core 30 ngày`, `Chăm chỉ 30 ngày`) and an ended one (`… – Squat 3.000`).
- Test levels (SA review, item 5): component and e2e scenarios name the seeded challenges as they appear (`… – Không bỏ buổi`, `… – Squat 3.000`); database scenarios may use `Không bỏ buổi` as a fixture name. No seeded upcoming challenge has nobody joined, so "Change every field before anyone joins", "Delete confirmation with nobody joined" and "Type unlocks when the only participant left" are component (fake API) or database tests, not e2e.
- Knowledge: decision [/decisions/edit-challenge.md](../../../knowledge/decisions/edit-challenge.md) (draft), glossary terms, log line.

## Out of scope

- Undoing a cancel (the confirmation says `Không hoàn tác được.`).
- Ending a running challenge early with results or penalties (shortening it); a cancel is the only way to stop one.
- Cancelling an upcoming challenge (it is deleted instead) or an ended one.
- Changing the end day, or any field but the name, description and reward, of a running challenge ("Không cho đổi").
- Any edit to an ended or cancelled challenge, and deleting a running, ended or cancelled challenge.
- Editing or removing a participant's check-ins, entries, baseline or photos.
- Removing a participant from a challenge (a member can still leave a non-commit challenge as today).
- Changing what members may do; members get no edit or delete.
- Adding a past-start check to creating a challenge (the create form keeps today's behaviour).
- An edit history or undo of a delete.

## Stakeholder answers (GATE 1, 2026-12-29: "Duyệt")

- **Q2:** (a) keep the photo, shown on no screen ("Giữ ảnh, không hiện").
- **Q3:** (b) refuse the later save ("Từ chối người lưu sau"), with `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`; nothing of it is saved and the form keeps the input. Not the recommended option; the two-editor scenarios were revised.
- **Q-C1:** (a) cells after the cancel day read `không check-in`.
- **Proposed defaults:** all accepted (Q1, Q4, Q5, Q6, Q7, Q8, Q9, the passed participant sees only `Đã hủy`, ranking stops at the cancel day, older iPhone builds accepted until a new build).
- **After GATE 1 (PO, proposed default, follows from Q3):** delete and cancel do not check whether the challenge was edited since the page loaded.

## Questions as asked at GATE 1

Each recommended option is already written into the spec delta.

- **Q2 Before photos of a deleted commit challenge** (pending). Facts from the SA review: after the delete no screen shows the photo, not even to its owner; the leader and the vice lead can still read it through the database and storage; the owner has no way to delete the file. Options: (a) keep the photo, shown on no screen, still readable by the leader and the vice lead through storage; (b) delete it with the challenge (needs a storage delete policy and a manual check on Supabase); (c) delete the photo record and leave the file unreferenced. Recommend (a): nothing is lost by a mistaken delete.
- **Q3 Two editors at once** (pending). Options: (a) the save sends only changed fields, the last save wins per field, no warning; (b) refuse the later save if someone else changed the challenge (`Challenge vừa được người khác sửa. Mở lại để xem bản mới.`); (c) the last save overwrites every field, those it did not touch included. Recommend (a): Đông's reward and Phi Le's name are both kept.
- **Q-C1 Grid cells after the cancel day** (pending). A 30-day challenge cancelled on day 3: how do cells 4 to 30 read? Options: (a) `không check-in`, as on an ended challenge (older apps show it right, no new state); (b) the grid stops at the cancel day; (c) a new neutral cell state `đã hủy` (older iPhone builds draw it without a label). Recommend (a).

## Proposed defaults (the stakeholder confirms them together)

- **Q1** Editing, deleting or cancelling a challenge notifies nobody and posts nothing to the feed, as deleting a workout does today.
- **Q4** Unsaved edits are dropped on `Hủy`, `← Tất cả challenge`, another tab or reload, like the create form.
- **Q5** A new start day may not be before today; choosing today starts the challenge at once.
- **Q6** "Joined" means joined now, not those who left: the `x tham gia` number on the list.
- **Q7** The new Vietnamese texts in the spec delta, including `Challenge cần có tên.` for a blank name.
- **Q9** Before the start, with people joined, everything but the type may change (minimum rate, penalty, targets, dates), and the joined members are not told.
- **Q8** A cancelled commit challenge takes no after photo, even in its original last three days.
- A participant who reached the minimum before the cancel sees only `Đã hủy`, not `Đã đạt yêu cầu`.
- Ranking percentages stop at the cancel day.
- **Older iPhone builds and a cancelled challenge**: accepted as described under What Changes until a new build is installed.
