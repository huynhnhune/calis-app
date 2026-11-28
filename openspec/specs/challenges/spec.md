# challenges Specification

## Purpose

Keeps the group motivated with challenges: cumulative totals, improvement, consistency and commitment challenges with a minimum rate, a penalty and private before/after photos.

## Requirements

### Requirement: Challenge types and ranking
A challenge SHALL be one of total, progress, consistency or commit, with start and end dates. Rankings SHALL order participants by total value, percentage improvement, days, or commitment rate respectively.

#### Scenario: Progress ranking
- **GIVEN** Vy improved dead hang from 25s to 41s and Phi Le from 95s to 118s
- **WHEN** the progress challenge is ranked
- **THEN** Vy ranks above Phi Le

### Requirement: Commitment progress
For a commit challenge, a participant's rate SHALL be check-in days divided by elapsed days (today counts only once checked in). The system SHALL report days done, days needed (minimum rate × total days, rounded up), days left and whether reaching the minimum is still possible.

#### Scenario: Core 30 ngày
- **GIVEN** a 30-day commit challenge with a 75% minimum
- **WHEN** a participant asks for their progress
- **THEN** days needed is 23

#### Scenario: Minimum no longer reachable
- **GIVEN** 10 days remain and a participant has 12 of 23 days
- **WHEN** they check their progress
- **THEN** the system reports that the minimum can no longer be reached

### Requirement: Joining a commit challenge needs a before photo
A member SHALL join a commit challenge only by submitting a before photo; the after photo SHALL be accepted only during the last three days or after the end.

#### Scenario: Join without a photo
- **WHEN** a member tries to join a commit challenge without a before photo
- **THEN** the request is rejected

#### Scenario: Join with a before photo
- **WHEN** Leo picks a before photo and joins "Core 30 ngày"
- **THEN** the photo is uploaded as a private challenge photo and Leo becomes a participant

#### Scenario: After photo in the last three days
- **GIVEN** "Core 30 ngày" ends in two days and Leo has joined
- **WHEN** Leo submits an after photo
- **THEN** the photo is attached to Leo's participation

### Requirement: Photo privacy
Commit-challenge photos SHALL be readable only by their owner and the leader and SHALL never appear in the feed.

#### Scenario: Another member reads a photo
- **WHEN** a member requests another participant's before photo
- **THEN** access is denied

### Requirement: One check-in per day
A participant SHALL check in to a commit challenge at most once per day, only between its start and end.

#### Scenario: Second check-in
- **WHEN** a participant checks in twice on the same day
- **THEN** the day is counted once

#### Scenario: Check in from the challenge card
- **GIVEN** Leo takes part in "Core 30 ngày" and has not checked in today
- **WHEN** Leo taps the check-in button on the challenge
- **THEN** today is counted for Leo and the button shows that today is done

### Requirement: Result and penalty
After the end date, participants below the minimum SHALL be marked as penalised with the challenge's penalty text.

#### Scenario: Below minimum at the end
- **GIVEN** a participant finished with 20 of 30 days and a minimum of 23
- **WHEN** the challenge has ended
- **THEN** the participant is marked as penalised

### Requirement: Creating challenges
Only the leader SHALL create a challenge, giving its name, type and dates; a commit challenge also takes a minimum rate (default 75%) and a penalty, and a total challenge a target.

#### Scenario: Create Core 30 ngày
- **WHEN** the leader creates a commit challenge "Core 30 ngày" from 1 to 30 December with a 75% minimum and a penalty
- **THEN** the challenge is saved with those values and members can see it
