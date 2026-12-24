# profile Specification

## Purpose

Shows each member their progress and lets the leader understand every member, while respecting each member's privacy choices.

## Requirements

### Requirement: Fitness tests and records
Members SHALL record fitness tests (Max Push-ups, Max Pull-ups, Max Dips, Plank, Dead Hang) and see their history, personal best and change over time.

#### Scenario: New personal best
- **WHEN** a member records a value above their previous best
- **THEN** it becomes their personal best

### Requirement: Body metrics privacy
Each member SHALL choose whether others see their body metrics as hidden, percent change only, or full values. Everyone else, including the leader, SHALL see only what that choice allows.

#### Scenario: Percent only
- **GIVEN** Đông shares percent change only
- **WHEN** the leader views Đông's body metrics
- **THEN** the leader sees percentage changes and no absolute values

#### Scenario: Hidden
- **GIVEN** a member hides body metrics
- **WHEN** another member views them
- **THEN** nothing is shown

### Requirement: Skills
Members SHALL see their stage on each skill ladder (Front lever, Planche, Handstand, Muscle-up) and record a new stage.

#### Scenario: Level up
- **WHEN** a member records the next stage of Planche
- **THEN** their Planche stage increases by one

### Requirement: Strength Score and strengths
The system SHALL compute Strength Score as (max pull-ups + max push-ups + max dips) divided by body weight, and strengths for pull, push and core against targets above the advanced level.

#### Scenario: Strength Score
- **GIVEN** 16 pull-ups, 42 push-ups, 22 dips and 69 kg
- **WHEN** the score is computed
- **THEN** it equals 80 / 69, about 1.16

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
