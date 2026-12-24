## RENAMED Requirements

- FROM: `### Requirement: Leader member view`
- TO: `### Requirement: Leader and vice lead member view`

## MODIFIED Requirements

### Requirement: Leader and vice lead member view
The leader and the vice lead SHALL see any member's training data in Giao bài › `Từng thành viên`: tests, skills, four-week attendance (`attendance`) and skipped exercises with reasons (`member_skips`). Body metrics and the Strength Score (`strength_score`) SHALL follow the member's privacy choice for both.

#### Scenario: Attendance
- **GIVEN** Đông completed 10 of 12 planned days in the last four weeks
- **WHEN** the leader opens Đông in `Từng thành viên`
- **THEN** `Chuyên cần 28 ngày` reads `10/12 ngày · 83%`

#### Scenario: Recent skips
- **GIVEN** Đông skipped Squat with the reason "Đau gối" two days ago
- **WHEN** the leader opens Đông in `Từng thành viên`
- **THEN** `Bài bỏ qua gần đây` lists `{that day} · Squat: Đau gối`

#### Scenario: Vice lead sees a member's attendance
- **GIVEN** Đông is the vice lead and Leo completed 10 of 12 planned days in the last four weeks
- **WHEN** Đông opens Leo in `Từng thành viên`
- **THEN** `Chuyên cần 28 ngày` reads `10/12 ngày · 83%`

#### Scenario: Vice lead sees a member's recent skips
- **GIVEN** Đông is the vice lead and Leo skipped Squat two days ago with the reason "Đau gối"
- **WHEN** Đông opens Leo in `Từng thành viên`
- **THEN** `Bài bỏ qua gần đây` lists `{that day} · Squat: Đau gối`

#### Scenario: Vice lead sees no hidden body metrics
- **GIVEN** Đông is the vice lead and Leo hides his body metrics
- **WHEN** Đông opens Leo in `Từng thành viên`
- **THEN** there is no `Chỉ số cơ thể` section

#### Scenario: Strength Score of a private member is hidden from the vice lead
- **GIVEN** Đông is the vice lead and Leo hides his body metrics
- **WHEN** Đông reads Leo's Strength Score
- **THEN** `strength_score` returns nothing

#### Scenario: Member cannot read another member's attendance
- **WHEN** Becky, a member, reads Leo's attendance or skips
- **THEN** the request is rejected
