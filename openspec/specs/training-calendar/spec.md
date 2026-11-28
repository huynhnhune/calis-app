# training-calendar Specification

## Purpose

Lets each member plan which weekdays they train, confirm each day as park, self-training or rest, and see weekly progress or a streak.

## Requirements

### Requirement: Default training days per level
The leader SHALL set default training weekdays for each level. A member without their own plan SHALL follow their level's default.

#### Scenario: Member follows the level default
- **GIVEN** level base trains Monday, Wednesday and Friday
- **WHEN** a base member without their own plan looks at a Thursday
- **THEN** Thursday is a planned rest day for them

### Requirement: Self-chosen training days take effect tomorrow
A member SHALL be able to choose their own weekdays, with at least one day. The new plan SHALL apply from the next day in the group's time zone, never to today or the past.

#### Scenario: Change applies tomorrow
- **GIVEN** today is Thursday and Becky trains every day except Wednesday and Sunday
- **WHEN** Becky changes her plan to Monday, Wednesday and Friday
- **THEN** today remains a training day for Becky
- **AND** from tomorrow her training days are Monday, Wednesday and Friday

#### Scenario: Empty plan is rejected
- **WHEN** a member submits a plan with no weekdays
- **THEN** the request is rejected

### Requirement: Leader override
The leader SHALL be able to set a member's training days effective immediately, and to return the member to the level default.

#### Scenario: Override for an injured member
- **WHEN** the leader sets Đông's days to Monday, Thursday and Saturday
- **THEN** Đông's plan changes from today

### Requirement: Daily confirmation
For today and future days a member SHALL be able to confirm a day as park, self or rest, change it, or clear it. Confirming park SHALL register attendance for that day's park session when one exists and is not cancelled.

#### Scenario: Confirm park
- **GIVEN** there is a park session today
- **WHEN** Leo confirms today as park
- **THEN** Leo is listed among the people going to today's session

#### Scenario: Past days cannot be confirmed
- **WHEN** a member tries to confirm a day before today
- **THEN** the request is rejected

### Requirement: Who trains on a day
For any day, members SHALL see who confirmed park, who confirmed self, who rests (confirmed or planned) and who has not confirmed.

#### Scenario: Group summary
- **GIVEN** three members confirmed self-training and one has a planned rest day
- **WHEN** a member opens the day
- **THEN** the summary shows three self-training, one resting and the rest not confirmed

### Requirement: Streak for daily trainers only
Only members whose training days are all seven days SHALL have a streak: the number of consecutive completed days ending today, or yesterday if today is not finished. Resting or missing a day SHALL reset it. There SHALL be no streak freezes.

#### Scenario: Daily trainer rests
- **GIVEN** Leo trains every day and has completed the last 23 days
- **WHEN** Leo marks today as rest
- **THEN** Leo's streak is 0

#### Scenario: Changing mind the same day
- **GIVEN** Leo marked today as rest after a 23-day streak
- **WHEN** Leo changes today to self-training
- **THEN** Leo's streak is 23 again

#### Scenario: Member with rest days has no streak
- **WHEN** a member whose plan has rest days asks for their streak
- **THEN** no streak is returned

### Requirement: Weekly count
Every member SHALL see this week's completed days against planned training days, Monday to Sunday. Training on a planned rest day SHALL count as an extra completed day.

#### Scenario: Weekly progress
- **GIVEN** Becky plans four training days this week and completed two of them
- **WHEN** Becky opens the calendar
- **THEN** the weekly count reads 2 of 4
