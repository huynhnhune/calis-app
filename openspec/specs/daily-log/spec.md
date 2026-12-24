# daily-log Specification

## Purpose

Records what each member actually did each day: ticks, skips with reasons and completion, preserved as history.

## Requirements

### Requirement: Tick and skip with a reason
For today, a member SHALL tick each assigned item or skip it with a non-empty reason. A skipped item SHALL not be ticked.

#### Scenario: Skip without a reason
- **WHEN** a member skips an item with an empty reason
- **THEN** the request is rejected

### Requirement: Completing a day
A member SHALL complete today only when every item is ticked or skipped with a reason. Completion SHALL record the time and mark the day done.

#### Scenario: Incomplete list
- **GIVEN** today's workout has five items and only three are ticked
- **WHEN** the member tries to complete the day
- **THEN** the request is rejected

#### Scenario: All handled
- **GIVEN** four items are ticked and one is skipped with the reason "Đau gối"
- **WHEN** the member completes the day
- **THEN** the day is done with one skip recorded

### Requirement: History snapshot
Completing a day SHALL store the exact items, ticks and skip reasons. Later changes to assignments or lessons SHALL NOT change that history.

#### Scenario: Leader edits after completion
- **GIVEN** Leo completed today's workout
- **WHEN** the leader replaces today's assignment
- **THEN** Leo's history for today still shows the items he completed

### Requirement: Leader and vice lead see skips
The leader and the vice lead SHALL see every member's skipped items with reasons, per day and per past park session (`day_skips`). Members SHALL NOT.

#### Scenario: Skip shown to the leader
- **GIVEN** Đông skipped Squat with "Đau gối"
- **WHEN** the leader opens today's assignments
- **THEN** the leader sees "Đông skipped Squat: Đau gối"

#### Scenario: Skip shown to the vice lead
- **GIVEN** Đông is the vice lead and Leo skipped Squat today with "Đau gối"
- **WHEN** Đông opens today's assignments
- **THEN** Đông sees "Leo skipped Squat: Đau gối"

#### Scenario: Member cannot read the day's skips
- **WHEN** Becky, a member, reads the day's skips
- **THEN** the request is rejected

### Requirement: Own log only
A member SHALL only write their own log; members of the group SHALL be able to read completion status and results.

#### Scenario: Writing someone else's log
- **WHEN** a member tries to complete another member's day
- **THEN** the request is rejected
