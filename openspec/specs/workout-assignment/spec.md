# workout-assignment Specification

## Purpose

Delivers the right workout to the right people each day while keeping the leader's planning effort low.

## Requirements

### Requirement: Assign to a level or a person
The leader SHALL assign a list of items to a level or to one member for a date. A member-specific assignment SHALL replace that member's level assignment on the same date.

#### Scenario: Personal assignment overrides the level
- **GIVEN** level mid and member Đông both have assignments for today
- **WHEN** Đông opens today's workout
- **THEN** Đông sees the personal assignment

### Requirement: Assign many days at once
The leader SHALL be able to assign the same items to several dates in one action. Re-assigning a date for the same target SHALL replace the previous assignment.

#### Scenario: Next week's training days
- **WHEN** the leader assigns a lesson to level mid for five dates
- **THEN** each of the five dates has that assignment for level mid

### Requirement: Resting members do not receive workouts
Members on a planned or confirmed rest day SHALL NOT be counted as receiving that day's level assignment, and assigning only to resting people SHALL be rejected.

#### Scenario: Whole level rests
- **GIVEN** every base member rests on Thursday
- **WHEN** the leader assigns a workout to level base for Thursday
- **THEN** the request is rejected as nobody trains

### Requirement: Planning view
The leader SHALL see, for the next seven days and each level, whether a workout is assigned, missing, or not needed because everyone rests, and the number of days still missing.

#### Scenario: Missing days
- **GIVEN** only today has assignments
- **WHEN** the leader opens the planning view
- **THEN** future training days of each level are marked missing and counted

### Requirement: Only the leader assigns
Members SHALL read their own assignments and SHALL NOT create or change assignments.

#### Scenario: Member assigns
- **WHEN** a member tries to create an assignment
- **THEN** the request is rejected
