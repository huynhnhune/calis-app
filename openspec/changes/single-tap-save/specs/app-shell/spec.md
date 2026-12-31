## ADDED Requirements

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
