## RENAMED Requirements

- FROM: `### Requirement: Only the leader assigns`
- TO: `### Requirement: Only the leader and the vice lead assign`

## MODIFIED Requirements

### Requirement: Only the leader and the vice lead assign
The leader and the vice lead SHALL create, change and delete assignments, with the same rules (`assign_workout`, `delete_assignment`, `assignment_overview`). Members SHALL read their own assignments and SHALL NOT create or change assignments. When the leader and the vice lead save a workout for the same target and day, the last save SHALL be kept, with no warning (D3).

#### Scenario: Member assigns
- **WHEN** a member tries to create an assignment
- **THEN** the request is rejected

#### Scenario: Vice lead assigns a level workout
- **GIVEN** Đông is the vice lead
- **WHEN** Đông assigns a workout to level mid for tomorrow
- **THEN** every member of level mid who trains tomorrow has that workout

#### Scenario: Vice lead cannot assign a day in the past
- **GIVEN** Đông is the vice lead
- **WHEN** Đông assigns a workout for yesterday
- **THEN** the request is rejected, as for the leader

#### Scenario: Vice lead deletes a workout
- **GIVEN** Đông is the vice lead and level mid has a workout tomorrow
- **WHEN** Đông deletes it with `Xóa bài`
- **THEN** level mid has no workout tomorrow

#### Scenario: Vice lead sees the plan
- **GIVEN** Đông is the vice lead and level mid has a workout tomorrow
- **WHEN** Đông opens Giao bài
- **THEN** the planning view shows tomorrow's workout for level mid, as it does for Phi Le

#### Scenario: Last save wins between leader and vice lead
- **GIVEN** Đông is the vice lead, and Phi Le and Đông each have the editor open for level mid tomorrow
- **WHEN** Phi Le assigns his workout and then Đông assigns his
- **THEN** level mid has Đông's workout tomorrow and nobody is warned
