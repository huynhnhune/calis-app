# challenges Specification

## Purpose

Keeps the group motivated with challenges: cumulative totals, improvement, consistency and commitment challenges with a minimum rate, a penalty and private before/after photos.

## Requirements

### Requirement: Challenge types and ranking
A challenge SHALL be one of total, progress, consistency or commit, with start and end dates. Rankings SHALL order participants by total value, percentage improvement, days, or commitment rate respectively.

#### Scenario: Progress ranking
- **GIVEN** Vy improved dead hang from 25s to 41s and Phi Le from 95s to 118s
- **WHEN** the progress challenge is ranked
- **THEN** Vy ranks above Phi Le

### Requirement: Commitment progress
For a commit challenge, a participant's rate SHALL be check-in days divided by elapsed days (today counts only once checked in). The system SHALL report days done, days needed (minimum rate × total days, rounded up), days left and whether reaching the minimum is still possible.

#### Scenario: Core 30 ngày
- **GIVEN** a 30-day commit challenge with a 75% minimum
- **WHEN** a participant asks for their progress
- **THEN** days needed is 23

#### Scenario: Minimum no longer reachable
- **GIVEN** 10 days remain and a participant has 12 of 23 days
- **WHEN** they check their progress
- **THEN** the system reports that the minimum can no longer be reached

### Requirement: Joining a commit challenge needs a before photo
A member SHALL join a commit challenge only by submitting a before photo; the after photo SHALL be accepted only during the last three days or after the end.

#### Scenario: Join without a photo
- **WHEN** a member tries to join a commit challenge without a before photo
- **THEN** the request is rejected

#### Scenario: Join with a before photo
- **WHEN** Leo picks a before photo and joins "Core 30 ngày"
- **THEN** the photo is uploaded as a private challenge photo and Leo becomes a participant

#### Scenario: After photo in the last three days
- **GIVEN** "Core 30 ngày" ends in two days and Leo has joined
- **WHEN** Leo submits an after photo
- **THEN** the photo is attached to Leo's participation

### Requirement: Photo privacy
Commit-challenge photos SHALL be readable only by their owner, the leader and the vice lead (Q6) and SHALL never appear in the feed. The join section SHALL say `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and the before-photo button `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem`.

#### Scenario: Another member reads a photo
- **WHEN** a member requests another participant's before photo
- **THEN** access is denied

#### Scenario: Vice lead sees commitment photos
- **GIVEN** Đông is the vice lead and Leo joined "Core 30 ngày" with a before photo
- **WHEN** Đông reads the challenge's participant photos
- **THEN** Đông gets Leo's before photo

#### Scenario: A member still sees only their own commitment photos
- **GIVEN** Đông is the vice lead and Leo and Becky joined "Core 30 ngày" with before photos
- **WHEN** Becky, a member, reads the challenge's participant photos
- **THEN** Becky gets only her own

#### Scenario: Join section names who sees the photos
- **GIVEN** Leo has not joined the commit challenge "Core 30 ngày"
- **WHEN** Leo opens it
- **THEN** it reads `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and the photo button `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem`

### Requirement: One check-in per day
A participant SHALL check in to a commit challenge at most once per day, only between its start and end.

#### Scenario: Second check-in
- **WHEN** a participant checks in twice on the same day
- **THEN** the day is counted once

#### Scenario: Check in from the challenge card
- **GIVEN** Leo takes part in "Core 30 ngày" and has not checked in today
- **WHEN** Leo taps the check-in button on the challenge
- **THEN** today is counted for Leo and the button shows that today is done

### Requirement: Result and penalty
After the end date, participants below the minimum SHALL be marked as penalised with the challenge's penalty text. A cancelled challenge SHALL mark nobody as penalised, whatever their days (stakeholder, 2026-12-29).

#### Scenario: Below minimum at the end
- **GIVEN** a participant finished with 20 of 30 days and a minimum of 23
- **WHEN** the challenge has ended
- **THEN** the participant is marked as penalised

#### Scenario: Cancelled challenge penalises nobody
- **GIVEN** a participant had 5 of 23 needed days when the commit challenge was cancelled
- **WHEN** the original end day has passed
- **THEN** the participant is not marked as penalised

### Requirement: Creating challenges
Only the leader and the vice lead SHALL create a challenge, giving its name, type and dates; a commit challenge also takes a minimum rate (default 75%) and a penalty, and a total challenge a target.

#### Scenario: Create Core 30 ngày
- **WHEN** the leader creates a commit challenge "Core 30 ngày" from 1 to 30 December with a 75% minimum and a penalty
- **THEN** the challenge is saved with those values and members can see it

#### Scenario: Vice lead creates a challenge
- **GIVEN** Đông is the vice lead
- **WHEN** Đông creates a commit challenge "Core 30 ngày" from 1 to 30 December with a 75% minimum and a penalty
- **THEN** the challenge is saved with those values and members can see it

#### Scenario: Member cannot create a challenge
- **WHEN** Leo, a member, tries to create a challenge
- **THEN** the request is rejected

### Requirement: Check-in day grid
On a joined commit or consistency challenge the page SHALL show one cell per challenge day, start to end, in date order, named `Ngày {n}, {dd/mm}: {state}`. The state SHALL be `đã check-in`, `không check-in` (a past day without a check-in, days before joining included, as the rate counts them), `hôm nay, chưa check-in`, `hôm nay, đã check-in` or `chưa tới`.

#### Scenario: One cell per challenge day
- **GIVEN** Đông has joined "Thử thách 23 ngày", which runs 23 days
- **WHEN** Đông opens the challenge
- **THEN** the grid shows 23 cells whose accessible names run from `Ngày 1` to `Ngày 23` in date order

#### Scenario: Checked-in days and missed days
- **GIVEN** "Thử thách 23 ngày" started 13 days ago, Đông checked in on days 1 to 12 and not yesterday (day 13)
- **WHEN** Đông opens the challenge
- **THEN** cells 1 to 12 read `đã check-in` and cell 13 reads `không check-in`

#### Scenario: Today before check-in and upcoming days
- **GIVEN** today is day 14 of "Thử thách 23 ngày" and Đông has not checked in today
- **WHEN** Đông opens the challenge
- **THEN** cell 14 reads `hôm nay, chưa check-in` and cells 15 to 23 read `chưa tới`

#### Scenario: Checked cells match the day count
- **GIVEN** Nhật has 2 check-ins in "Core 30 ngày", which runs 30 days with a 75% minimum
- **WHEN** Nhật opens the challenge
- **THEN** the grid has 30 cells, exactly 2 read `đã check-in` and the progress line reads `2/23 ngày cần đạt`

#### Scenario: Days before joining show as missed
- **GIVEN** a 30-day commit challenge started two days ago and Leo joins it today
- **WHEN** Leo opens the challenge
- **THEN** cells 1 and 2 read `không check-in` and cell 3 reads `hôm nay, chưa check-in`

#### Scenario: Upcoming challenge has no today cell
- **GIVEN** Leo has joined a commit challenge that starts tomorrow
- **WHEN** Leo opens the challenge
- **THEN** every cell reads `chưa tới`

#### Scenario: Ended challenge has no today cell
- **GIVEN** a 30-day commit challenge ended yesterday and Leo checked in on 20 of its days
- **WHEN** Leo opens the challenge
- **THEN** 20 cells read `đã check-in`, 10 read `không check-in` and none reads `hôm nay, chưa check-in` or `hôm nay, đã check-in`

#### Scenario: Today follows Vietnam time
- **GIVEN** it is 00:30 on a day of "Core 30 ngày" in Asia/Ho_Chi_Minh (still the previous day in UTC) and Đông has joined
- **WHEN** Đông opens the challenge
- **THEN** the cell of the Vietnam date reads `hôm nay, chưa check-in`

### Requirement: Check-in grid on the card
The grid SHALL sit after the status pill (commit only) and before the summary line, which comes before `Check-in hôm nay`. While the days load the card SHALL show `Đang tải ngày check-in…`; if loading fails it SHALL show an alert with the error text and keep the pill, the line and `Check-in hôm nay` usable. The grid SHALL appear right after joining, without a reload.

#### Scenario: Card order is pill, grid, line, button
- **GIVEN** Đông has joined "Core 30 ngày" and has not checked in today
- **WHEN** Đông opens the challenge
- **THEN** the status pill, the grid, the line `0/23 ngày cần đạt · còn 28 ngày` and `Check-in hôm nay` appear in that order

#### Scenario: Grid shows a loading text
- **GIVEN** Đông has joined "Core 30 ngày" and the check-in days have not loaded yet
- **WHEN** Đông opens the challenge
- **THEN** `Đang tải ngày check-in…` is shown where the grid will be

#### Scenario: Grid load failure keeps check-in usable
- **GIVEN** Đông has joined "Core 30 ngày" and loading the check-in days fails
- **WHEN** Đông opens the challenge
- **THEN** an alert shows the error text, no grid is shown, and the status pill, the progress line and `Check-in hôm nay` are shown and `Check-in hôm nay` can be tapped

#### Scenario: Grid appears right after joining
- **GIVEN** Becky has not joined "Core 30 ngày", which started two days ago
- **WHEN** Becky joins with a before photo
- **THEN** without a reload the grid shows 30 cells, cells 1 and 2 read `không check-in` and cell 3 reads `hôm nay, chưa check-in`

### Requirement: Check-in updates the grid
Checking in with `Check-in hôm nay` SHALL turn today's cell to `hôm nay, đã check-in`, and the state SHALL survive a reload. A failed check-in SHALL leave today's cell unchecked, show an alert with the error text and let the member tap `Check-in hôm nay` again.

#### Scenario: Check-in marks today in the grid
- **GIVEN** Đông takes part in "Core 30 ngày" and has not checked in today
- **WHEN** Đông taps `Check-in hôm nay`
- **THEN** cell 3 reads `hôm nay, đã check-in` and the button is replaced by `Hôm nay đã check-in`

#### Scenario: Checked-in today survives reload
- **GIVEN** Đông checked in to "Core 30 ngày" today
- **WHEN** Đông reloads the page and opens the challenge again
- **THEN** cell 3 reads `hôm nay, đã check-in`

#### Scenario: Failed check-in leaves today unchecked
- **GIVEN** Đông takes part in "Core 30 ngày", has not checked in today, and the check-in request fails
- **WHEN** Đông taps `Check-in hôm nay`
- **THEN** cell 3 still reads `hôm nay, chưa check-in`, an alert shows the error text and `Check-in hôm nay` can be tapped again

### Requirement: Check-in grid is read-only and personal
Grid cells SHALL NOT be buttons: tapping one SHALL NOT check in, undo a check-in or check in for a past day. The grid SHALL show only the viewer's own check-ins, and SHALL NOT appear for anyone who has not joined the challenge, the leader and the vice lead included.

#### Scenario: Tapping a past cell checks in nothing
- **GIVEN** Đông missed yesterday in "Thử thách 23 ngày"
- **WHEN** Đông taps yesterday's cell
- **THEN** the cell is not a button, no check-in is recorded and the cell still reads `không check-in`

#### Scenario: Grid shows only my own days
- **GIVEN** Nhật checked in to "Core 30 ngày" yesterday and Đông did not
- **WHEN** Đông opens the challenge
- **THEN** cell 2 reads `không check-in`

#### Scenario: Member who has not joined sees no grid
- **GIVEN** Becky has not joined "Core 30 ngày"
- **WHEN** Becky opens the challenge
- **THEN** no check-in grid is shown and the join section is shown

#### Scenario: Leader who has not joined sees no grid
- **GIVEN** Phi Le has not joined "Thử thách 23 ngày"
- **WHEN** Phi Le opens the challenge
- **THEN** no check-in grid is shown

#### Scenario: Vice lead who has not joined sees no grid
- **GIVEN** Becky is the vice lead and has not joined "Thử thách 23 ngày"
- **WHEN** Becky opens the challenge
- **THEN** no check-in grid is shown

### Requirement: Grid on commit and consistency challenges
The check-in grid SHALL appear on commit and consistency challenges; total and progress challenges SHALL show none. On a commit challenge the grid SHALL replace the progress bar and its minimum marker, and the status pill and the line `x/y ngày cần đạt · còn n ngày` SHALL stay. On a consistency challenge the summary line SHALL read `{x}/{target} ngày`. Leaving a consistency challenge SHALL hide the grid; rejoining SHALL keep earlier check-ins, and days while away SHALL read `không check-in`.

#### Scenario: Consistency challenge shows the grid
- **GIVEN** Leo has joined a running 30-day consistency challenge with a target of 26 days that started four days ago, and checked in on days 1 and 3
- **WHEN** Leo opens the challenge
- **THEN** the grid has 30 cells, cells 1 and 3 read `đã check-in`, cells 2 and 4 read `không check-in`, cell 5 reads `hôm nay, chưa check-in` and `Check-in hôm nay` is shown

#### Scenario: Consistency summary line shows the target
- **GIVEN** Leo has joined a running 30-day consistency challenge with a target of 26 days, checked in on days 1 and 3 and not today
- **WHEN** Leo opens the challenge
- **THEN** the grid, the line `2/26 ngày` and `Check-in hôm nay` appear in that order, with no status pill

#### Scenario: Leaving a consistency challenge hides the grid
- **GIVEN** Leo has joined a running consistency challenge
- **WHEN** Leo taps `Rời challenge` and `Xác nhận rời`
- **THEN** no check-in grid is shown and the join section is shown

#### Scenario: Rejoining keeps earlier check-ins
- **GIVEN** in a running consistency challenge Leo checked in on days 1 and 2, left on day 2 and rejoins on day 5
- **WHEN** Leo opens the challenge
- **THEN** cells 1 and 2 read `đã check-in`, cells 3 and 4 read `không check-in` and cell 5 reads `hôm nay, chưa check-in`

#### Scenario: Total challenge shows no grid
- **GIVEN** Leo has joined a running total challenge
- **WHEN** Leo opens the challenge
- **THEN** no check-in grid is shown

#### Scenario: Progress challenge shows no grid
- **GIVEN** Leo has joined a running progress challenge
- **WHEN** Leo opens the challenge
- **THEN** no check-in grid is shown

#### Scenario: Grid replaces the progress bar
- **GIVEN** Đông has joined "Thử thách 23 ngày"
- **WHEN** Đông opens the challenge
- **THEN** the grid is shown, no progress bar or minimum marker is shown, and the pill `Không thể đạt 96%` and the line `12/23 ngày cần đạt · còn 10 ngày` are shown

### Requirement: Consistency challenge target
The leader SHALL give every new consistency challenge a target number of days, a whole number greater than 0; a consistency challenge without one SHALL NOT be created. A consistency challenge created before this rule without a target SHALL show the summary line `{x} ngày đã check-in` (proposed default, for the SA to confirm).

#### Scenario: Create form asks for a consistency target
- **GIVEN** the leader picks the type `Chăm chỉ (số ngày)` in the create form
- **WHEN** the target field `Mục tiêu (số ngày)` is empty, 0 or not a whole number
- **THEN** `Tạo challenge` cannot be tapped

#### Scenario: Create consistency challenge with a target
- **WHEN** the leader creates a consistency challenge "Không bỏ buổi" over 31 days with the target 26
- **THEN** the challenge is saved with the target 26 and its joined members see the line `0/26 ngày`

#### Scenario: Consistency challenge without a target is rejected
- **WHEN** a consistency challenge is sent to the database without a target, or with a target of 0 or 2.5
- **THEN** the request is rejected and no challenge is saved

#### Scenario: Old consistency challenge without a target
- **GIVEN** Leo has joined a running consistency challenge created before this change with no target, and has checked in on 2 days
- **WHEN** Leo opens the challenge
- **THEN** the grid is shown and the summary line reads `2 ngày đã check-in`

### Requirement: Who edits and deletes challenges
Only the leader and the vice lead SHALL edit, delete or cancel a challenge, and the database SHALL refuse anyone else with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` The challenge page SHALL show them `Sửa challenge` while the challenge has not ended or been cancelled and `Xóa challenge` while it has not started; a member SHALL see neither. `Sửa challenge` SHALL open a form named `Sửa challenge` filled with the challenge's saved values.

#### Scenario: Leader opens the edit form with saved values
- **GIVEN** the upcoming seeded challenge "… – Không bỏ buổi" is a consistency challenge with the target 26 that starts in 7 days
- **WHEN** Phi Le opens it and taps `Sửa challenge`
- **THEN** the form `Sửa challenge` shows the name "… – Không bỏ buổi", the type `Chăm chỉ (số ngày)`, its start and end days and `Mục tiêu (số ngày)` 26

#### Scenario: Edit form shows the exercise and the team target
- **GIVEN** "Squat tháng 1" is a total challenge with the exercise Squat, `Mục tiêu (tổng rep)` 500 and `Mục tiêu cả nhóm` 3000 that starts in 5 days
- **WHEN** Phi Le taps `Sửa challenge`
- **THEN** the form shows `Bài tập` Squat, `Mục tiêu (tổng rep)` 500 and `Mục tiêu cả nhóm` 3000

#### Scenario: Vice lead edits a challenge
- **GIVEN** Đông is the vice lead and "… – Không bỏ buổi" starts in 7 days
- **WHEN** Đông renames it "Không bỏ buổi tháng 1" and taps `Lưu thay đổi`
- **THEN** the form closes and every member sees the name "Không bỏ buổi tháng 1"

#### Scenario: Member sees no edit or delete
- **GIVEN** Leo is a member and "… – Không bỏ buổi" starts in 7 days
- **WHEN** Leo opens it
- **THEN** neither `Sửa challenge` nor `Xóa challenge` is shown

#### Scenario: Member edit is refused by the database
- **WHEN** Leo, a member, sends a new name for "Không bỏ buổi" to the database
- **THEN** the request is refused with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the name is unchanged

#### Scenario: Member delete is refused by the database
- **WHEN** Leo, a member, sends a delete of "Không bỏ buổi" to the database
- **THEN** the request is refused with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the challenge still exists

### Requirement: Editing an upcoming challenge
While today in Asia/Ho_Chi_Minh is before the start day, every field of the create form SHALL be editable with the create form's checks, and the challenge SHALL keep its participants. Once someone has joined (and not left), the type SHALL be locked: the type select SHALL be disabled with `Đã có người tham gia nên không đổi được loại challenge.` and the database SHALL refuse a new type with that text.

#### Scenario: Change every field before anyone joins
- **GIVEN** a commit challenge "Core tháng 1" starts in 5 days and nobody has joined
- **WHEN** Phi Le changes it to the type `Chăm chỉ (số ngày)` with the target 20, new start and end days and a new description, and taps `Lưu thay đổi`
- **THEN** the challenge is saved as a consistency challenge with the target 20, those days and that description, and no minimum rate

#### Scenario: Change days with participants keeps them joined
- **GIVEN** "… – Không bỏ buổi" starts in 7 days and 7 members have joined
- **WHEN** Phi Le moves its start one day later and taps `Lưu thay đổi`
- **THEN** the new start day is saved and the challenge still has 7 participants

#### Scenario: Type is locked once someone joined
- **GIVEN** "… – Không bỏ buổi" starts in 7 days and 7 members have joined
- **WHEN** Phi Le opens `Sửa challenge`
- **THEN** the type select is disabled and `Đã có người tham gia nên không đổi được loại challenge.` is shown

#### Scenario: Database refuses a new type with participants
- **GIVEN** "Không bỏ buổi" starts in 7 days and Leo has joined
- **WHEN** a new type `total` for it is sent to the database
- **THEN** the request is refused with `Đã có người tham gia nên không đổi được loại challenge.` and the type is unchanged

#### Scenario: Type unlocks when the only participant left
- **GIVEN** a consistency challenge starts in 5 days, Leo joined it and then left
- **WHEN** Phi Le opens `Sửa challenge`
- **THEN** the type select can be changed

#### Scenario: Edit form refuses a wrong consistency target
- **GIVEN** Phi Le is editing "… – Không bỏ buổi", which starts in 7 days
- **WHEN** `Mục tiêu (số ngày)` is empty, 0 or 2.5
- **THEN** `Lưu thay đổi` cannot be tapped

#### Scenario: Edit form refuses an end before the start
- **GIVEN** Phi Le is editing "… – Không bỏ buổi", which starts in 7 days
- **WHEN** the end day is set before the start day
- **THEN** `Lưu thay đổi` cannot be tapped

#### Scenario: Database refuses a wrong consistency target on edit
- **GIVEN** "Không bỏ buổi" is a consistency challenge that starts in 7 days
- **WHEN** a target of 0 for it is sent to the database
- **THEN** the request is refused with `Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.` and the target is unchanged

### Requirement: Only changed fields count
A save SHALL send only the fields the editor changed. The database SHALL treat a field it receives with its saved value, after the create form's normalising (empty text as none, numbers as numbers), as unchanged, and fields not sent as unchanged. The state SHALL be judged on the stored dates. A blank name SHALL not be saved: the form SHALL disable `Lưu thay đổi` and the database SHALL refuse it with `Challenge cần có tên.`

#### Scenario: Name-only save on a running progress challenge
- **GIVEN** "Treo xà lâu hơn" is a running progress challenge with the exercise Dead hang
- **WHEN** Phi Le changes only its name and taps `Lưu thay đổi`
- **THEN** the new name is saved and the exercise and dates are unchanged

#### Scenario: Unchanged locked field sent with its saved value
- **GIVEN** "Core 30 ngày" is running
- **WHEN** a new name and its saved end day are sent to the database
- **THEN** the new name is saved

#### Scenario: Form refuses a blank name
- **GIVEN** Phi Le is editing "Core 30 ngày"
- **WHEN** the name is empty or only spaces
- **THEN** `Lưu thay đổi` cannot be tapped

#### Scenario: Database refuses a blank name
- **GIVEN** "Core 30 ngày" is running
- **WHEN** a name of only spaces is sent to the database
- **THEN** the request is refused with `Challenge cần có tên.` and the name is unchanged

### Requirement: New start day not in the past
When an upcoming challenge's start day is changed, the new start day SHALL be today or later in Asia/Ho_Chi_Minh (proposed default, Q5). The form SHALL not let a past day be saved, and the database SHALL refuse it with `Ngày bắt đầu không được trước hôm nay.` A start day of today SHALL be accepted and the challenge SHALL then be running.

#### Scenario: Form refuses a start day in the past
- **GIVEN** Phi Le is editing "… – Không bỏ buổi", which starts in 7 days
- **WHEN** he sets the start day to yesterday
- **THEN** `Lưu thay đổi` cannot be tapped

#### Scenario: Database refuses a start day in the past
- **GIVEN** "Không bỏ buổi" starts in 7 days
- **WHEN** a start day of yesterday for it is sent to the database
- **THEN** the request is refused with `Ngày bắt đầu không được trước hôm nay.` and the start day is unchanged

#### Scenario: Moving the start to today starts the challenge
- **GIVEN** "… – Không bỏ buổi" starts in 7 days
- **WHEN** Phi Le sets its start day to today and taps `Lưu thay đổi`
- **THEN** the challenge is saved and listed among the running challenges with `Check-in hôm nay` for its participants

### Requirement: Editing a running challenge
From the start day to the end day only the name, the description and the reward SHALL be editable. The form SHALL show only `Tên challenge`, `Mô tả` and `Phần thưởng` with `Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.` The database SHALL refuse any other changed field, the end day included, with `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.`

#### Scenario: Rename a running challenge
- **GIVEN** "Core 30 ngày" is running
- **WHEN** Phi Le changes its name to "Core 30 ngày tháng 12", its description and its reward, and taps `Lưu thay đổi`
- **THEN** the three values are saved and the participants, check-ins and days are unchanged

#### Scenario: Running form shows only name, description and reward
- **GIVEN** "Core 30 ngày" is running
- **WHEN** Phi Le taps `Sửa challenge`
- **THEN** the form shows only `Tên challenge`, `Mô tả` and `Phần thưởng`, and `Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.`

#### Scenario: Database refuses a new end day on a running challenge
- **GIVEN** "Core 30 ngày" is running
- **WHEN** a later end day for it is sent to the database
- **THEN** the request is refused with `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` and the end day is unchanged

#### Scenario: Database refuses a new penalty on a running challenge
- **GIVEN** "Core 30 ngày" is running
- **WHEN** a new penalty or minimum rate for it is sent to the database
- **THEN** the request is refused with `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` and the penalty and minimum rate are unchanged

#### Scenario: Running challenge has no delete
- **GIVEN** "Core 30 ngày" is running
- **WHEN** Phi Le opens it
- **THEN** `Sửa challenge` is shown and `Xóa challenge` is not

### Requirement: Ended challenge is locked
After the end day a challenge SHALL NOT change: its page SHALL show neither `Sửa challenge` nor `Xóa challenge`, and the database SHALL refuse any edit with `Challenge đã kết thúc nên không sửa được nữa.` and any delete with `Chỉ xóa được challenge chưa bắt đầu.`

#### Scenario: Ended challenge shows no edit or delete
- **GIVEN** the seeded challenge "… – Squat 3.000" ended last month
- **WHEN** Phi Le opens it
- **THEN** neither `Sửa challenge` nor `Xóa challenge` is shown

#### Scenario: Database refuses renaming an ended challenge
- **GIVEN** "Squat 3.000" has ended
- **WHEN** a new name for it is sent to the database
- **THEN** the request is refused with `Challenge đã kết thúc nên không sửa được nữa.` and the name is unchanged

### Requirement: Deleting an upcoming challenge
The leader and the vice lead SHALL delete a challenge only before its start day, after confirming. The confirmation SHALL read `Xóa challenge này? {n} người đã tham gia sẽ mất đăng ký.`, or `Xóa challenge này? Chưa ai tham gia.` when nobody has joined, with `Xác nhận xóa` and `Thôi`. Deleting SHALL remove the challenge and every registration for everyone; the database SHALL refuse deleting a started challenge with `Chỉ xóa được challenge chưa bắt đầu.`

#### Scenario: Delete confirmation names the participants
- **GIVEN** "… – Không bỏ buổi" starts in 7 days and 7 members have joined
- **WHEN** Phi Le taps `Xóa challenge`
- **THEN** `Xóa challenge này? 7 người đã tham gia sẽ mất đăng ký.` is shown with `Xác nhận xóa` and `Thôi`, and the challenge still exists

#### Scenario: Delete confirmation with nobody joined
- **GIVEN** "Core tháng 1" starts in 5 days and nobody has joined
- **WHEN** Phi Le taps `Xóa challenge`
- **THEN** `Xóa challenge này? Chưa ai tham gia.` is shown

#### Scenario: Thôi keeps the challenge
- **GIVEN** the delete confirmation of "… – Không bỏ buổi" is shown
- **WHEN** Phi Le taps `Thôi`
- **THEN** the confirmation closes and "… – Không bỏ buổi" and its 7 participants are unchanged

#### Scenario: Confirmed delete removes the challenge for everyone
- **GIVEN** "… – Không bỏ buổi" starts in 7 days and Leo has joined it
- **WHEN** Phi Le taps `Xóa challenge` and `Xác nhận xóa`
- **THEN** Phi Le is back on the challenge list without it, and after a reload Leo's list has no "… – Không bỏ buổi" and Leo has no registration for it

#### Scenario: Database refuses deleting a running challenge
- **GIVEN** "Core 30 ngày" is running
- **WHEN** a delete of it is sent to the database
- **THEN** the request is refused with `Chỉ xóa được challenge chưa bắt đầu.` and the challenge, its participants and check-ins remain

#### Scenario: Deleting a commit challenge keeps before photos private
- **GIVEN** a commit challenge starts in 3 days and Leo joined it with a before photo
- **WHEN** Phi Le deletes the challenge
- **THEN** Leo's before photo is not deleted (Q2); Leo, the leader and the vice lead can still read it through the database; no other member can; and no screen shows it (album, feed, challenge page)

### Requirement: Saving after the challenge changed
Every save and delete SHALL be judged by the database on the server's Vietnam day at the moment of saving. A refused save SHALL keep the form open with the input and show the error text; the saved challenge SHALL stay unchanged. A challenge deleted meanwhile SHALL give `Challenge này không còn nữa.`

#### Scenario: Challenge starts while the form is open
- **GIVEN** Phi Le opened `Sửa challenge` on "… – Không bỏ buổi" the day before its start day and the Vietnam day turns to the start day
- **WHEN** he saves a new end day
- **THEN** `Challenge đã bắt đầu: chỉ sửa được tên, mô tả và phần thưởng.` is shown, the form keeps his input and the end day is unchanged

#### Scenario: Name-only save after the start is kept
- **GIVEN** Phi Le opened `Sửa challenge` on "… – Không bỏ buổi" the day before its start day and the Vietnam day turns to the start day
- **WHEN** he changes only the name and saves
- **THEN** the new name is saved

#### Scenario: Challenge ends while the form is open
- **GIVEN** Phi Le opened `Sửa challenge` on a running challenge on its end day and the Vietnam day turns to the next day
- **WHEN** he saves a new name
- **THEN** `Challenge đã kết thúc nên không sửa được nữa.` is shown, the form keeps his input and the name is unchanged

#### Scenario: Challenge deleted while the form is open
- **GIVEN** Phi Le has `Sửa challenge` open on "… – Không bỏ buổi" and Đông, the vice lead, deletes it
- **WHEN** Phi Le saves
- **THEN** `Challenge này không còn nữa.` is shown and no challenge is created or changed

#### Scenario: Second delete of the same challenge
- **GIVEN** Phi Le and Đông both see the delete confirmation of "… – Không bỏ buổi" and Đông confirms first
- **WHEN** Phi Le taps `Xác nhận xóa`
- **THEN** `Challenge này không còn nữa.` is shown

#### Scenario: Someone joins while the type is being changed
- **GIVEN** Phi Le has `Sửa challenge` open on a challenge nobody had joined, starting in 5 days, and Leo joins it
- **WHEN** Phi Le saves a new type
- **THEN** `Đã có người tham gia nên không đổi được loại challenge.` is shown and the type is unchanged

#### Scenario: Member joins a deleted challenge
- **GIVEN** Leo has the upcoming seeded challenge "… – Không bỏ buổi" open and Phi Le deletes it
- **WHEN** Leo taps `Tham gia challenge`
- **THEN** `Challenge này không còn nữa.` is shown and Leo is not a participant of any challenge by that name

#### Scenario: Open page of a deleted challenge shows the list
- **GIVEN** Leo has the upcoming seeded challenge "… – Không bỏ buổi" open and Phi Le deletes it
- **WHEN** Leo's challenge list reloads
- **THEN** Leo sees the challenge list without "… – Không bỏ buổi"

### Requirement: Edited by someone else since the form opened
A save SHALL be refused with `Challenge vừa được người khác sửa. Mở lại để xem bản mới.` when any edit of the challenge was saved since the editor opened the form, even to another field (stakeholder, Q3 (b)). Nothing of it SHALL be saved and the form SHALL keep the input. Joins, leaves and check-ins SHALL NOT count as edits. The database SHALL check role, existence, cancelled and ended first, then this, then the locked fields.

#### Scenario: Second save of the same field is refused
- **GIVEN** Phi Le and Đông, the vice lead, both opened `Sửa challenge` on "… – Không bỏ buổi"
- **WHEN** Đông saves the name "Không bỏ buổi A" and then Phi Le saves the name "Không bỏ buổi B"
- **THEN** Phi Le sees `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`, his form keeps "Không bỏ buổi B" and the challenge is named "Không bỏ buổi A"

#### Scenario: Second save of a different field is refused
- **GIVEN** Phi Le and Đông, the vice lead, both opened `Sửa challenge` on "… – Không bỏ buổi"
- **WHEN** Đông saves a new reward and then Phi Le saves a new name
- **THEN** Phi Le sees `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`, the challenge has Đông's reward and its old name

#### Scenario: Reopening the form shows the new version and saves
- **GIVEN** Phi Le's save of "… – Không bỏ buổi" was refused because Đông had saved a new reward
- **WHEN** Phi Le closes the form, taps `Sửa challenge` again, changes the name and saves
- **THEN** the form showed Đông's reward, and the challenge has Phi Le's name and Đông's reward

#### Scenario: Member activity does not block a save
- **GIVEN** Phi Le has `Sửa challenge` open on the running "Chăm chỉ 30 ngày"
- **WHEN** Leo joins it, Nhật checks in, Đông leaves it, and then Phi Le saves a new name
- **THEN** the new name is saved

#### Scenario: Same editor saves again after their own save
- **GIVEN** Phi Le saved a new name for "… – Không bỏ buổi"
- **WHEN** he taps `Sửa challenge` again, changes the reward and saves
- **THEN** the reward is saved

#### Scenario: Retry after a failed request saves
- **GIVEN** Phi Le's save of a new name for "… – Không bỏ buổi" failed because the connection dropped and nobody else edited it
- **WHEN** he taps `Lưu thay đổi` again
- **THEN** the new name is saved

#### Scenario: Cancelled check comes before the edited check
- **GIVEN** Phi Le has `Sửa challenge` open on "Core 30 ngày", Đông saves a new name and then cancels it
- **WHEN** Phi Le saves
- **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown

### Requirement: Delete and cancel do not check for edits
Deleting and cancelling SHALL NOT be refused because the challenge was edited since the page loaded; they SHALL follow only their own role and state rules (proposed default).

#### Scenario: Delete after another editor's save goes ahead
- **GIVEN** Phi Le has "… – Không bỏ buổi" open and Đông, the vice lead, saves a new name for it
- **WHEN** Phi Le taps `Xóa challenge` and `Xác nhận xóa`
- **THEN** the challenge is deleted

#### Scenario: Cancel after another editor's save goes ahead
- **GIVEN** Phi Le has "Core 30 ngày" open and Đông, the vice lead, saves a new reward for it
- **WHEN** Phi Le taps `Hủy challenge` and `Xác nhận hủy`
- **THEN** the challenge is cancelled

### Requirement: Unsaved challenge edits
Unsaved changes in `Sửa challenge` SHALL be dropped, with no warning, when the leader taps `Hủy`, goes back with `← Tất cả challenge`, opens another tab or reloads the page, as in the create form (Q4); the saved challenge SHALL stay unchanged.

#### Scenario: Hủy drops the changes
- **GIVEN** Phi Le changed the name in `Sửa challenge` on "… – Không bỏ buổi" without saving
- **WHEN** he taps `Hủy`
- **THEN** the form closes and the challenge page shows "… – Không bỏ buổi"

#### Scenario: Another tab drops the changes
- **GIVEN** Phi Le changed the name in `Sửa challenge` on "… – Không bỏ buổi" without saving
- **WHEN** he opens the Lịch tab and comes back to Nhóm › Challenge
- **THEN** no edit form is open and the challenge is still named "… – Không bỏ buổi"

#### Scenario: Reload drops the changes
- **GIVEN** Phi Le changed the name in `Sửa challenge` on "… – Không bỏ buổi" without saving
- **WHEN** he reloads the page
- **THEN** no edit form is open and the challenge is still named "… – Không bỏ buổi"

### Requirement: No notification for challenge edits
Editing, deleting or cancelling a challenge SHALL NOT send a notification to anyone or post to the feed (Q1), as deleting a workout does not.

#### Scenario: Editing and deleting notify nobody
- **GIVEN** Leo has joined "… – Không bỏ buổi" and has notifications on
- **WHEN** Phi Le changes its start day and later deletes it
- **THEN** no notification is created for Leo or anyone else

#### Scenario: Cancelling notifies nobody
- **GIVEN** Leo has joined the running "Core 30 ngày" and has notifications on
- **WHEN** Phi Le cancels it
- **THEN** no notification and no feed event is created

### Requirement: Cancelling a running challenge
The leader and the vice lead SHALL cancel a challenge only from its start day to its end day (Vietnam day, checked by the database). A running challenge's page SHALL show them `Hủy challenge`, which asks `Hủy challenge này? Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.` with `Xác nhận hủy` and `Thôi`. The database SHALL refuse cancelling an upcoming or ended challenge with `Chỉ hủy được challenge đang chạy.`

#### Scenario: Leader cancels a running challenge
- **GIVEN** "Core 30 ngày" is running and 4 members have joined
- **WHEN** Phi Le taps `Hủy challenge` and `Xác nhận hủy`
- **THEN** the challenge is cancelled and its page shows `Đã hủy`

#### Scenario: Vice lead cancels a running challenge
- **GIVEN** Đông is the vice lead and "Chăm chỉ 30 ngày" is running
- **WHEN** Đông taps `Hủy challenge` and `Xác nhận hủy`
- **THEN** the challenge is cancelled

#### Scenario: Cancel confirmation says data is kept
- **GIVEN** "Core 30 ngày" is running
- **WHEN** Phi Le taps `Hủy challenge`
- **THEN** `Hủy challenge này? Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.` is shown with `Xác nhận hủy` and `Thôi`, and the challenge is not cancelled yet

#### Scenario: Thôi keeps the challenge running
- **GIVEN** the cancel confirmation of "Core 30 ngày" is shown
- **WHEN** Phi Le taps `Thôi`
- **THEN** the confirmation closes and "Core 30 ngày" is still running with `Check-in hôm nay` for its participants

#### Scenario: Member sees no cancel
- **GIVEN** Leo is a member and "Core 30 ngày" is running
- **WHEN** Leo opens it
- **THEN** `Hủy challenge` is not shown

#### Scenario: Member cancel is refused by the database
- **WHEN** Leo, a member, sends a cancel of the running "Core 30 ngày" to the database
- **THEN** the request is refused with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the challenge is still running

#### Scenario: Upcoming challenge offers delete, not cancel
- **GIVEN** "… – Không bỏ buổi" starts in 7 days
- **WHEN** Phi Le opens it
- **THEN** `Xóa challenge` is shown and `Hủy challenge` is not

#### Scenario: Database refuses cancelling an upcoming challenge
- **GIVEN** "Không bỏ buổi" starts in 7 days
- **WHEN** a cancel of it is sent to the database
- **THEN** the request is refused with `Chỉ hủy được challenge đang chạy.` and the challenge is not cancelled

#### Scenario: Database refuses cancelling an ended challenge
- **GIVEN** "Squat 3.000" has ended
- **WHEN** a cancel of it is sent to the database
- **THEN** the request is refused with `Chỉ hủy được challenge đang chạy.` and `Hủy challenge` is not shown on its page

### Requirement: Cancelled challenge is frozen
A cancelled challenge SHALL accept no join, check-in, logged value, leaving, after photo (Q8), edit, delete or second cancel. The database SHALL refuse each with `Challenge đã hủy nên không thay đổi được nữa.` (proposed default). Its page SHALL show none of `Tham gia challenge`, `Check-in hôm nay`, `Ghi`, `Rời challenge`, the after-photo button, `Sửa challenge`, `Xóa challenge` or `Hủy challenge`.

#### Scenario: Cancelled challenge page has no actions
- **GIVEN** "Chăm chỉ 30 ngày" was cancelled and Đông had joined it
- **WHEN** Đông, the vice lead, opens it
- **THEN** none of `Check-in hôm nay`, `Rời challenge`, `Sửa challenge`, `Xóa challenge` or `Hủy challenge` is shown

#### Scenario: Member who had not joined cannot join a cancelled challenge
- **GIVEN** "Core 30 ngày" was cancelled and Becky had not joined it
- **WHEN** Becky opens it
- **THEN** no join section is shown, and a join sent to the database is refused with `Challenge đã hủy nên không thay đổi được nữa.`

#### Scenario: Database refuses a check-in on a cancelled challenge
- **GIVEN** "Core 30 ngày" was cancelled and Nhật had joined it
- **WHEN** a check-in by Nhật for today is sent to the database
- **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and no check-in is recorded

#### Scenario: Database refuses leaving a cancelled challenge
- **GIVEN** "Chăm chỉ 30 ngày" was cancelled and Đông had joined it
- **WHEN** a leave by Đông is sent to the database
- **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and Đông is still a participant

#### Scenario: Database refuses an after photo on a cancelled challenge
- **GIVEN** a commit challenge in its last three days was cancelled and Leo had joined it
- **WHEN** Leo's after photo for it is sent to the database
- **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and no after photo is attached

#### Scenario: Database refuses editing a cancelled challenge
- **GIVEN** "Core 30 ngày" was cancelled
- **WHEN** a new name for it is sent to the database
- **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and the name is unchanged

#### Scenario: Database refuses deleting a cancelled challenge
- **GIVEN** "Core 30 ngày" was cancelled
- **WHEN** a delete of it is sent to the database
- **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.` and the challenge, its participants and check-ins remain

### Requirement: Cancelled challenge keeps its data
Cancelling SHALL keep every participant, check-in, logged value and photo. The check-in grid, the ranking and the commitment photos SHALL stay readable as before, to the same people. The grid of a cancelled challenge SHALL have no today cell and no `chưa tới` cell: every day without a check-in, the cancel day and the days after it included, SHALL read `không check-in` (Q-C1), and a check-in made on the cancel day SHALL read `đã check-in`.

#### Scenario: Grid and ranking stay after cancelling
- **GIVEN** Nhật checked in to "Core 30 ngày" on days 1 and 2, and Phi Le cancels it on day 3
- **WHEN** Nhật opens the challenge
- **THEN** the grid has 30 cells, cells 1 and 2 read `đã check-in`, cell 3 and cells 4 to 30 read `không check-in` (Q-C1), and the ranking still lists the 4 participants with their days

#### Scenario: Commitment photos stay visible to the leader
- **GIVEN** Leo joined a commit challenge with a before photo and it was cancelled
- **WHEN** Phi Le opens it
- **THEN** `Ảnh cam kết của thành viên` still shows Leo's before photo

#### Scenario: Total challenge keeps its logged values
- **GIVEN** Becky logged 110 and 75 in a running total challenge
- **WHEN** Phi Le cancels it and Becky opens it
- **THEN** the ranking shows Becky's total of 185

### Requirement: Ranking stops at the cancel day
On a cancelled commit or consistency challenge, every share of days (the ranking percentage and the commitment rate) SHALL count the days from the start to the cancel day only, so it SHALL not fall in the days after the cancel.

#### Scenario: Ranking stops at the cancel day
- **GIVEN** Nhật checked in to "Core 30 ngày" on days 1 and 2 and it was cancelled on day 3
- **WHEN** Nhật opens the ranking 10 days later
- **THEN** Nhật's share reads 67% (2 of 3 days)

### Requirement: Cancelled challenge in the list and on its page
A cancelled challenge SHALL be listed in the `Đã kết thúc (n)` fold, with the pill `Đã hủy` in place of the days left. Its page SHALL show `Đã hủy` once (as the commit status pill for a participant, otherwise beside the type) and `Dữ liệu được giữ lại, không ai bị phạt.` It SHALL show no `Không thể đạt`, `Chưa đạt` or `Hình phạt` text, and the commit line SHALL read `x/y ngày cần đạt · còn 0 ngày`.

#### Scenario: Cancelled challenge folds with the ended ones
- **GIVEN** "Core 30 ngày" was running and "… – Squat 3.000" had ended
- **WHEN** Phi Le cancels "Core 30 ngày" and opens the list
- **THEN** "Core 30 ngày" is not among the running challenges, the fold reads `Đã kết thúc (2)` and its row shows the pill `Đã hủy` and no progress bar

#### Scenario: Participant page of a cancelled commit challenge
- **GIVEN** Đông had 12 of 23 days in "Thử thách 23 ngày", whose minimum could no longer be reached, and it was cancelled
- **WHEN** Đông opens it
- **THEN** the status pill reads `Đã hủy`, the line reads `12/23 ngày cần đạt · còn 0 ngày`, `Dữ liệu được giữ lại, không ai bị phạt.` is shown, and no text contains `Không thể đạt`, `Chưa đạt` or `Hình phạt`

#### Scenario: Participant who had reached the minimum before the cancel
- **GIVEN** Nhật had reached the minimum of a commit challenge before it was cancelled
- **WHEN** Nhật opens it
- **THEN** the status pill reads `Đã hủy` and `Đã đạt yêu cầu` is not shown

#### Scenario: Non-participant page of a cancelled challenge
- **GIVEN** "Chăm chỉ 30 ngày" was cancelled and Leo had not joined it
- **WHEN** Leo opens it
- **THEN** `Đã hủy` is shown beside the type, with `Dữ liệu được giữ lại, không ai bị phạt.`

### Requirement: Cancelling while others act
The database SHALL judge a cancel and every other action on the order they reach it. An action that reached it before the cancel SHALL be kept; one after SHALL be refused with `Challenge đã hủy nên không thay đổi được nữa.` A refused action SHALL keep the screen's input and show that text. A second cancel SHALL be refused with the same text and leave the first cancel as it was.

#### Scenario: Check-in after the cancel is refused
- **GIVEN** Nhật has "Core 30 ngày" open with `Check-in hôm nay`, and Phi Le cancels it
- **WHEN** Nhật taps `Check-in hôm nay`
- **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown and today is not counted

#### Scenario: Check-in before the cancel is kept
- **GIVEN** Nhật checked in to "Core 30 ngày" today
- **WHEN** Phi Le cancels it later the same day
- **THEN** today's cell of Nhật reads `đã check-in`

#### Scenario: Edit form open when the challenge is cancelled
- **GIVEN** Phi Le has `Sửa challenge` open on "Core 30 ngày" and Đông, the vice lead, cancels it
- **WHEN** Phi Le saves a new name
- **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown, the form keeps his input and the name is unchanged

#### Scenario: Cancelling twice
- **GIVEN** Phi Le and Đông both see the cancel confirmation of "Core 30 ngày" and Đông confirms first
- **WHEN** Phi Le taps `Xác nhận hủy`
- **THEN** `Challenge đã hủy nên không thay đổi được nữa.` is shown, and in the database the cancel day and the canceller stay as Đông's cancel set them

### Requirement: Cancelled is checked first
In edit, delete, cancel, join, leave, logging and the after photo, the database SHALL check "cancelled" right after the role and the challenge's existence, before any date rule, so a cancelled challenge always answers `Challenge đã hủy nên không thay đổi được nữa.`

#### Scenario: Cancelled challenge past its end day gives the cancelled text
- **GIVEN** "Core 30 ngày" was cancelled and its original end day has passed
- **WHEN** a new name for it is sent to the database
- **THEN** the request is refused with `Challenge đã hủy nên không thay đổi được nữa.`, not `Challenge đã kết thúc nên không sửa được nữa.`

### Requirement: Cancelled challenge after its end day
A cancelled challenge SHALL stay cancelled after its original end day: nobody SHALL be marked as penalised, it SHALL stay in the `Đã kết thúc (n)` fold with `Đã hủy`, and its page SHALL show no result text (`Bạn đã đạt mức tối thiểu.` or `Chưa đạt. Hình phạt: …`).

#### Scenario: No penalty after the original end day
- **GIVEN** "Core 30 ngày" was cancelled on day 3 and its original end day was yesterday, and Nhật has 2 of 23 days
- **WHEN** Nhật's result is read
- **THEN** Nhật is not marked as penalised and the page shows `Đã hủy` and no `Chưa đạt. Hình phạt: …`

### Requirement: Older app and a cancelled challenge
An iPhone build installed before this change works out the status from the dates only. The database SHALL still refuse its check-in, logged value, join, leave or after photo on a cancelled challenge, which that build shows as `Challenge chưa bắt đầu hoặc đã kết thúc.` That build may keep `Check-in hôm nay` and, after the original end day, show `Chưa đạt. Hình phạt: …`; this is accepted until it is updated (proposed default, manual check).

#### Scenario: Older app check-in on a cancelled challenge
- **GIVEN** Nhật uses an iPhone build made before this change and "Core 30 ngày" was cancelled
- **WHEN** Nhật taps `Check-in hôm nay`
- **THEN** the app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` and no check-in is recorded

#### Scenario: Older app leave on a cancelled challenge
- **GIVEN** Đông uses an iPhone build made before this change and "Chăm chỉ 30 ngày" was cancelled
- **WHEN** Đông taps `Rời challenge`
- **THEN** the app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` and Đông is still a participant

#### Scenario: Older app after photo on a cancelled challenge
- **GIVEN** Leo uses an iPhone build made before this change and a commit challenge in its last three days was cancelled
- **WHEN** Leo sends an after photo
- **THEN** the app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` and no after photo is attached

### Requirement: New apps never show a penalty for a cancelled challenge
The web app and every build made with this change SHALL never show a penalty, `Chưa đạt` or `Không thể đạt` for a cancelled challenge, before or after its original end day.

#### Scenario: New app shows no penalty for a cancelled challenge
- **GIVEN** "Thử thách 23 ngày" was cancelled while Đông's minimum could no longer be reached, and its original end day has passed
- **WHEN** Đông opens it in the web app
- **THEN** no text contains `Hình phạt`, `Chưa đạt` or `Không thể đạt`

### Requirement: Consistency target within the challenge's days
A consistency challenge's target SHALL NOT be larger than its number of days, start and end included; equal SHALL be allowed. The create and edit forms SHALL disable their save button and show `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).` The database SHALL refuse with `Mục tiêu không được lớn hơn số ngày của challenge.` On edit the rule SHALL apply only when the type, the target, the start or the end changes.

#### Scenario: Create form refuses a target above the days
- **GIVEN** the leader picks `Chăm chỉ (số ngày)` in the create form with a start and an end 31 days apart, both included
- **WHEN** `Mục tiêu (số ngày)` is 32
- **THEN** `Tạo challenge` cannot be tapped and `Mục tiêu không được lớn hơn số ngày của challenge (31 ngày).` is shown

#### Scenario: Target equal to the days is allowed
- **WHEN** the leader creates a consistency challenge over 31 days with the target 31
- **THEN** the challenge is saved with the target 31

#### Scenario: Edit form refuses a shorter end below the target
- **GIVEN** an upcoming consistency challenge runs 31 days with the target 26
- **WHEN** Phi Le sets its end so it runs 20 days in `Sửa challenge`
- **THEN** `Lưu thay đổi` cannot be tapped and `Mục tiêu không được lớn hơn số ngày của challenge (20 ngày).` is shown

#### Scenario: Database refuses a target above the days
- **WHEN** a consistency challenge over 31 days with the target 40 is sent to the database, or a new target of 40 for an upcoming 31-day consistency challenge
- **THEN** the request is refused with `Mục tiêu không được lớn hơn số ngày của challenge.` and nothing is saved

#### Scenario: Older challenge with a larger target keeps it
- **GIVEN** a running consistency challenge created before this change runs 30 days with the target 35
- **WHEN** Phi Le changes only its name and taps `Lưu thay đổi`
- **THEN** the new name is saved and the target is still 35

### Requirement: Commit type name
The type select of the create and edit forms SHALL name the commit type `Cam kết (ảnh trước/sau)`.

#### Scenario: Commit type reads Cam kết (ảnh trước/sau)
- **WHEN** the leader opens the create form or `Sửa challenge` on an upcoming challenge nobody has joined
- **THEN** the type select offers `Cam kết (ảnh trước/sau)` and no option reads `Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)`

### Requirement: Leaving asks first
`Rời challenge` SHALL open a dialog `Rời challenge này?` with `Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.` and the buttons `Thôi` and `Xác nhận rời`. Only `Xác nhận rời` SHALL leave, with one request however often it is tapped. A refused leave SHALL keep the dialog open with the error text.

#### Scenario: Rời challenge asks first
- **GIVEN** Leo has joined the running "Chăm chỉ 30 ngày"
- **WHEN** Leo taps `Rời challenge`
- **THEN** the dialog `Rời challenge này?` shows the body sentence with `Thôi` and `Xác nhận rời`, and Leo is still a participant

#### Scenario: Thôi keeps the participation
- **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo
- **WHEN** Leo taps `Thôi`
- **THEN** the dialog closes, Leo is still a participant and `Rời challenge` is shown

#### Scenario: Double tap on Xác nhận rời sends one request
- **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo
- **WHEN** Leo taps `Xác nhận rời` twice quickly
- **THEN** one leave request is sent and the join section is shown

#### Scenario: Leave error stays in the dialog
- **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo and the challenge was cancelled meanwhile
- **WHEN** Leo taps `Xác nhận rời`
- **THEN** the dialog stays open with `Challenge đã hủy nên không thay đổi được nữa.` and Leo is still a participant

### Requirement: One entry takes at most 10.000
An entry (`Ghi`) in a total or progress challenge SHALL be at most 10.000; 10.000 SHALL be allowed and the limit SHALL apply per entry, not per day. Above 10.000 the form SHALL disable `Ghi` and show `Mỗi lần ghi tối đa 10.000 rep.` The database SHALL refuse it with that text in the app, after its cancelled, joined and running checks, saving nothing and posting no ranking event. Check-ins and saved entries SHALL NOT change.

#### Scenario: Form refuses an entry above 10.000
- **GIVEN** Becky has joined the running "… – 7.000 Push-up"
- **WHEN** she types 10001 in `Số hôm nay`
- **THEN** `Ghi` cannot be tapped and `Mỗi lần ghi tối đa 10.000 rep.` is shown

#### Scenario: An entry of exactly 10.000 is saved
- **GIVEN** Becky has joined a running total challenge
- **WHEN** she logs 10000
- **THEN** the entry is saved and her total grows by 10.000

#### Scenario: Database refuses an entry above 10.000
- **GIVEN** Leo has joined the running progress challenge "Treo xà lâu hơn"
- **WHEN** an entry of 10001 by Leo is sent to the database
- **THEN** the request is refused with `Mỗi lần ghi tối đa 10.000 rep.`, nothing is saved and no ranking event is posted

#### Scenario: Several entries on one day still add up
- **GIVEN** Becky logged 10000 today in a running total challenge
- **WHEN** she logs 10000 again the same day
- **THEN** her total for today is 20.000

#### Scenario: Earlier checks keep their message
- **GIVEN** Becky has not joined a running total challenge
- **WHEN** an entry of 20000 by Becky is sent to the database
- **THEN** the request is refused with the database message `join the challenge first`, not the 10.000 limit
