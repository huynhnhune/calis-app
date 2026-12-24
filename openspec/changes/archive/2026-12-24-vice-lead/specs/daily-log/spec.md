## RENAMED Requirements

- FROM: `### Requirement: Leader sees skips`
- TO: `### Requirement: Leader and vice lead see skips`

## MODIFIED Requirements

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
