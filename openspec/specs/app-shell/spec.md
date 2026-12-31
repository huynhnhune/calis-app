# app-shell Specification

## Purpose

The frame around every screen: the tabs, the phone layout rules from the UI spec, and the trial mode that runs the real database rules in the browser without a server.

## Requirements

### Requirement: Navigation
The app SHALL have four tabs, Lịch, Tập chung, Nhóm and Tôi, opening on Lịch. The leader and the vice lead SHALL also see Giao bài, marked with a dot while some coming day has no workout assigned.

#### Scenario: Member tabs
- **WHEN** Leo opens the app
- **THEN** Leo sees the tabs Lịch, Tập chung, Nhóm and Tôi, and the Lịch screen

#### Scenario: Leader tab
- **WHEN** Phi Le opens the app
- **THEN** Phi Le also sees the Giao bài tab

#### Scenario: Vice lead sees the Giao bài tab
- **GIVEN** Đông is the vice lead
- **WHEN** Đông opens the app
- **THEN** Đông sees the tabs Lịch, Tập chung, Nhóm, Tôi and Giao bài

### Requirement: Mobile layout
On screens from 360px wide every tab SHALL fit the width without sideways scrolling, every control SHALL be at least 44px tall, and no text SHALL be smaller than 11px.

#### Scenario: Narrow phone
- **GIVEN** a 360px wide screen
- **WHEN** each tab is opened
- **THEN** nothing scrolls sideways, every control is at least 44px tall and no text is under 11px

### Requirement: Trial mode
A trial build SHALL run the production database rules inside the browser with a sample group, without a server or accounts, and SHALL let the viewer switch between members.

#### Scenario: Try without a server
- **GIVEN** a trial build
- **WHEN** it opens
- **THEN** it shows the sample group's calendar signed in as a member, and the header's member picker switches to another member

### Requirement: Vice lead sees the leader's controls
The vice lead SHALL see every control the leader sees: the Lịch shortcut to Giao bài in place of the member's reminder, `+ Thêm buổi` and the schedule settings, `Hủy buổi` and `Khôi phục` on Tập chung, `+ Tạo challenge`, `Thêm ảnh` or `Đổi ảnh` on Nhóm and `Gỡ ảnh bìa` in the cover photo view. A member SHALL see none. The vice lead's unsaved workout SHALL be kept and asked about as the leader's is.

#### Scenario: Vice lead sees the Lịch shortcut to Giao bài
- **GIVEN** Đông is the vice lead and level mid has no workout today
- **WHEN** Đông opens Lịch on today
- **THEN** Đông sees the shortcut `Giao bài · hôm nay`, as Phi Le does, and not the member's reminder

#### Scenario: Vice lead sees the session controls
- **GIVEN** Đông is the vice lead and next Tuesday's session is open and Thursday's is cancelled
- **WHEN** Đông opens Tập chung
- **THEN** Đông sees `+ Thêm buổi`, the schedule settings, `Hủy buổi` on Tuesday and `Khôi phục` on Thursday

#### Scenario: Vice lead sees challenge creation and the cover control
- **GIVEN** Đông is the vice lead and the group has a cover
- **WHEN** Đông opens Nhóm
- **THEN** Đông sees `+ Tạo challenge` and `Đổi ảnh`

#### Scenario: Vice lead sees the cover removal in the photo view
- **GIVEN** Đông is the vice lead and the group has a cover
- **WHEN** Đông opens the cover photo view
- **THEN** Đông sees `Gỡ ảnh bìa`

#### Scenario: A member still sees no leader controls
- **GIVEN** Đông is the vice lead and the group has a cover
- **WHEN** Leo, a member, opens each tab and the cover photo view
- **THEN** Leo sees no Giao bài tab, no Lịch shortcut to Giao bài, no `+ Thêm buổi`, no schedule settings, no `Hủy buổi`, no `Khôi phục`, no `+ Tạo challenge`, no `Thêm ảnh` or `Đổi ảnh` and no `Gỡ ảnh bìa`

#### Scenario: Vice lead sign-out with an unsaved workout asks first
- **GIVEN** Đông is the vice lead and has an unsaved `Bài mới` for level mid
- **WHEN** Đông signs out from the Tôi tab
- **THEN** the confirm dialog `Bỏ thay đổi?` asks before signing out

#### Scenario: Vice lead keeps a draft across tabs
- **GIVEN** Đông is the vice lead and has an unsaved `Bài mới` for level mid
- **WHEN** Đông opens Nhóm and comes back to Giao bài
- **THEN** the editor shows the unsaved workout as it was

### Requirement: Permission messages
A leader function refused for lack of the role SHALL show `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`; appointing or returning the vice lead refused SHALL show `Chỉ trưởng nhóm làm được việc này.` (D1). A person without the role who reaches Giao bài SHALL see `Chỉ trưởng nhóm và vice lead giao bài.` (D2).

#### Scenario: Refused leader function shows the leader or vice lead message
- **GIVEN** Leo is a member
- **WHEN** a request from Leo to cancel a session is rejected by the database
- **THEN** the app shows `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`

#### Scenario: Giao bài without the role says who assigns
- **GIVEN** Leo is a member
- **WHEN** the Giao bài screen is shown to Leo
- **THEN** it reads `Chỉ trưởng nhóm và vice lead giao bài.`

### Requirement: Role changes while the app is open
The app SHALL learn a changed role at its next role read: returning to the app, a tab switch after 30 seconds, or a reload. Until then a returned vice lead's save SHALL be rejected with `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` and the draft SHALL stay on screen; at the role read Giao bài SHALL go away and the draft with it, without a question (Q8). An appointed member SHALL get Giao bài at the role read.

#### Scenario: Saving after losing the role is rejected and keeps the draft
- **GIVEN** Đông is the vice lead with an unsaved `Bài mới` for level mid, and Phi Le returns Đông to member
- **WHEN** Đông taps the button to assign it before the app reads his role again
- **THEN** nothing is assigned, `Chỉ trưởng nhóm hoặc vice lead làm được việc này.` is shown and the draft stays in the editor

#### Scenario: Role read after losing the role removes Giao bài
- **GIVEN** Phi Le has returned Đông from vice lead to member while Đông has an unsaved `Bài mới` on Giao bài
- **WHEN** Đông returns to the app after it was in the background
- **THEN** the Giao bài tab is gone, the screen reads `Chỉ trưởng nhóm và vice lead giao bài.`, the draft is gone and nothing was asked

#### Scenario: Reload after losing the role hides Giao bài
- **GIVEN** Phi Le has returned Đông from vice lead to member
- **WHEN** Đông reloads the app
- **THEN** Đông sees the tabs Lịch, Tập chung, Nhóm and Tôi, and no Giao bài

#### Scenario: Appointed while the app is open
- **GIVEN** Leo has the app open on Lịch and Phi Le makes Leo the vice lead
- **WHEN** Leo switches tab more than 30 seconds later, returns to the app or reloads
- **THEN** Leo sees the Giao bài tab

### Requirement: A button that writes sends one request per tap
A button, form or picker that saves, creates, joins, checks in or otherwise writes SHALL send one request however quickly it is tapped more than once. A different choice (another exercise, another post, another member, another answer, or a return to an earlier choice) SHALL still be sent; only a repeat of the last choice SHALL be dropped. After a request has succeeded or failed, the next tap SHALL send again.

#### Scenario: Quick second tap sends nothing more
- **WHEN** a write button is tapped twice before the first request has finished
- **THEN** one request is sent

#### Scenario: Tapping again after a success sends again
- **GIVEN** a write button was tapped and its request succeeded
- **WHEN** it is tapped again
- **THEN** a second request is sent

#### Scenario: Tapping again after a failure sends again
- **GIVEN** a write button was tapped and its request failed
- **WHEN** it is tapped again
- **THEN** a second request is sent

#### Scenario: A different choice is still sent
- **WHEN** two different choices of the same control are tapped before the first request has finished
- **THEN** both requests are sent

#### Scenario: Going back to the first choice is still sent
- **WHEN** a control is set to choice A, then B, then A again before the first request has finished
- **THEN** all three requests are sent

#### Scenario: The same choice twice is sent once
- **WHEN** the same choice is tapped twice before the first request has finished
- **THEN** one request is sent

#### Scenario: Double tap on Gửi posts one comment
- **GIVEN** Leo typed a comment under a post on Bảng tin
- **WHEN** Leo taps `Gửi` twice in quick succession
- **THEN** one comment is posted

#### Scenario: Reactions on two different posts are both sent
- **WHEN** Leo reacts to two different posts on Bảng tin before the first reaction has been saved
- **THEN** both reactions are sent

#### Scenario: Double tap on Check-in hôm nay checks in once
- **GIVEN** Leo joined a running challenge
- **WHEN** Leo taps `Check-in hôm nay` twice in quick succession
- **THEN** one check-in is sent

#### Scenario: Double tap on Ghi logs once
- **GIVEN** Leo typed 20 in a total challenge
- **WHEN** Leo taps `Ghi` twice in quick succession
- **THEN** one entry of 20 is sent

#### Scenario: Double tap on Tham gia challenge joins once
- **WHEN** Leo taps `Tham gia challenge` twice in quick succession
- **THEN** one join is sent

#### Scenario: Double tap on Tạo challenge creates one challenge
- **GIVEN** Phi Le filled in a valid new challenge
- **WHEN** Phi Le taps `Tạo challenge` twice in quick succession
- **THEN** one challenge is created

#### Scenario: Double tap on Giao bài assigns once
- **GIVEN** Phi Le prepared a workout for a day
- **WHEN** Phi Le taps `Giao bài` twice in quick succession
- **THEN** one assignment is sent

#### Scenario: Double tap on Lưu saves the lesson once
- **GIVEN** Phi Le named a lesson in the Giao bài editor
- **WHEN** Phi Le taps `Lưu` twice in quick succession
- **THEN** one lesson is saved

#### Scenario: Double tap on Nhân bản copies the lesson once
- **WHEN** Phi Le taps `Nhân bản` on a lesson twice in quick succession
- **THEN** one copy is made

#### Scenario: Double tap on Lưu giáo án saves once
- **WHEN** Phi Le taps `Lưu giáo án` twice in quick succession
- **THEN** one lesson is saved

#### Scenario: Double tap on Lưu combo saves once
- **WHEN** Phi Le taps `Lưu combo` twice in quick succession
- **THEN** one combo is saved

#### Scenario: Double tap on Hoàn thành buổi tự tập completes once
- **WHEN** Leo taps `Hoàn thành buổi tự tập` twice in quick succession
- **THEN** one completion is sent

#### Scenario: Double tap on Check-in khi đến công viên checks in once
- **WHEN** Leo taps `Check-in khi đến công viên` twice in quick succession
- **THEN** one check-in is sent

#### Scenario: Double tap on Check-in in Tập chung checks in once
- **WHEN** Leo taps `Check-in` on a park session twice in quick succession
- **THEN** one check-in is sent

#### Scenario: Double tap on Thêm buổi và báo cả nhóm adds one session
- **GIVEN** Phi Le filled in a valid extra session
- **WHEN** Phi Le taps `Thêm buổi và báo cả nhóm` twice in quick succession
- **THEN** one session is added

#### Scenario: Ticking two different exercises sends both
- **WHEN** Leo ticks two different exercises of today's workout before the first tick has been saved
- **THEN** both ticks are sent

#### Scenario: Ticking, unticking and ticking again sends all three
- **WHEN** Leo ticks an exercise, unticks it and ticks it again before the first request has been saved
- **THEN** all three requests are sent and the exercise ends ticked

#### Scenario: Answering Tham gia then Không sends both
- **WHEN** Leo taps `Tham gia` and then `Không` on a session before the first answer has been saved
- **THEN** both answers are sent

#### Scenario: Double tap on Lên bậc advances once
- **WHEN** Leo taps `Lên bậc` on a skill twice in quick succession
- **THEN** the skill advances once

#### Scenario: Double tap on Lưu, áp dụng từ saves the schedule once
- **GIVEN** Leo chose new training days
- **WHEN** Leo taps `Lưu, áp dụng từ …` twice in quick succession
- **THEN** one save is sent

#### Scenario: Double tap on Vào nhóm joins once
- **GIVEN** a new member entered a code and a name
- **WHEN** they tap `Vào nhóm` twice in quick succession
- **THEN** one join is sent

#### Scenario: Double tap on Tạo mã mời creates one code
- **WHEN** Phi Le taps `Tạo mã mời` twice in quick succession
- **THEN** one invite code is created
