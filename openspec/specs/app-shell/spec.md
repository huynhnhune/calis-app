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
