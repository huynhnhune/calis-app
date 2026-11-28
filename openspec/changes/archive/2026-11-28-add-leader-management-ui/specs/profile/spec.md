## MODIFIED Requirements

### Requirement: Leader member view
The leader SHALL see any member's training data: tests, skills, four-week attendance and skipped exercises with reasons.

#### Scenario: Attendance
- **GIVEN** Đông completed 10 of 12 planned days in the last four weeks
- **WHEN** the leader opens Đông's profile
- **THEN** attendance shows 10 of 12, about 83%

#### Scenario: Recent skips
- **GIVEN** Đông skipped Squat with the reason "Đau gối" two days ago
- **WHEN** the leader opens Đông's profile
- **THEN** the leader sees Squat with the reason "Đau gối" and its date
