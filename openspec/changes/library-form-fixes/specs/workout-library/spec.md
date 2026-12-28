## ADDED Requirements

### Requirement: Library forms save only complete rows
The lesson and combo editors SHALL NOT save while the name or code is empty, a row has no exercise, or a number is not a whole number above zero. The disabled save button SHALL have the first reason under it, naming the row. A combo row in a lesson has rounds only, so its repetitions are not checked.

#### Scenario: Combo row without an exercise
- **GIVEN** a combo with pull-ups in row 1 and no exercise in row 2
- **WHEN** the leader looks at the save button
- **THEN** it is disabled and the reason asks to choose an exercise in row 2 or remove the row

#### Scenario: Combo with a wrong number
- **WHEN** the repetitions of a combo row are blank or below 1
- **THEN** saving is disabled, the number is marked and the reason names the exercise and its row

#### Scenario: Lesson row without an exercise
- **WHEN** one of a lesson's rows has no exercise
- **THEN** saving is disabled and the reason names the row

#### Scenario: Lesson with a wrong number
- **WHEN** the sets or the repetitions of a lesson row are blank
- **THEN** saving is disabled and the reason names the exercise, its row and which number is wrong

### Requirement: Unsaved library work survives another screen
A lesson or combo being written SHALL stay when the leader goes to another tab or screen, until it is saved or cancelled, the leader signs out or the page reloads.

#### Scenario: Combo draft survives another tab
- **GIVEN** an unsaved combo with the code 5md
- **WHEN** the leader opens Thành viên and comes back to Thư viện
- **THEN** the form is open with the code and rows as they were

#### Scenario: Lesson draft survives another screen
- **GIVEN** an unsaved lesson
- **WHEN** the leader leaves Giao bài and opens the lesson library again
- **THEN** the form is open with the name and rows as they were

#### Scenario: Cancelled draft is gone
- **WHEN** the leader cancels a combo, goes to another tab and comes back
- **THEN** no form is open

### Requirement: Combo rows are readable on a phone
A combo row SHALL give the exercise more width than its repetitions and SHALL keep both controls on one line.

#### Scenario: Combo row on a phone
- **WHEN** a combo with two rows is written on a 320, 360, 390 or 430px wide screen
- **THEN** in each row the exercise is wider than the number and both sit at the same height, and from 360px the placeholder is not cut
