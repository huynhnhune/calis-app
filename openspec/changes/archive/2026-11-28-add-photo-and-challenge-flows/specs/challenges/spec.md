## ADDED Requirements

### Requirement: Creating challenges
Only the leader SHALL create a challenge, giving its name, type and dates; a commit challenge also takes a minimum rate (default 75%) and a penalty, and a total challenge a target.

#### Scenario: Create Core 30 ngày
- **WHEN** the leader creates a commit challenge "Core 30 ngày" from 1 to 30 December with a 75% minimum and a penalty
- **THEN** the challenge is saved with those values and members can see it

## MODIFIED Requirements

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

### Requirement: One check-in per day
A participant SHALL check in to a commit challenge at most once per day, only between its start and end.

#### Scenario: Second check-in
- **WHEN** a participant checks in twice on the same day
- **THEN** the day is counted once

#### Scenario: Check in from the challenge card
- **GIVEN** Leo takes part in "Core 30 ngày" and has not checked in today
- **WHEN** Leo taps the check-in button on the challenge
- **THEN** today is counted for Leo and the button shows that today is done
