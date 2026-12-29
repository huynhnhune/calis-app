## ADDED Requirements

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

## MODIFIED Requirements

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
