## ADDED Requirements

### Requirement: Each workout of the day can be edited
Each workout shown for a day SHALL let the leader open it for editing, whether or not the editor is already open. It SHALL open that workout for the same target and day, as picking that target in the day's list of targets does. The day's workouts SHALL offer no delete: deleting stays in the editor.

#### Scenario: Every workout has its edit
- **GIVEN** level mid and Đông have workouts today
- **WHEN** Phi Le looks at today
- **THEN** each of the two workouts has "Sửa", neither offers a delete, and no editor opens

#### Scenario: A level's workout
- **GIVEN** level mid has a workout today
- **WHEN** Phi Le taps "Sửa" on level mid's workout
- **THEN** the editor shows level mid's workout of today, with its note, as an edit

#### Scenario: A personal workout
- **GIVEN** Đông has a personal workout today
- **WHEN** Phi Le taps "Sửa" on Đông's workout, changes the sets of the first exercise and saves
- **THEN** Đông's workout today has the new sets, and level mid's workout is unchanged

#### Scenario: Assigned by mistake
- **GIVEN** Phi Le gave Minh, who is in level mid, a personal workout today by mistake
- **WHEN** Phi Le taps "Sửa" on Minh's workout, then deletes it and confirms
- **THEN** Minh's workout today is level mid's again

#### Scenario: Another workout is being written
- **GIVEN** Phi Le changed the note of a new workout for level adv and has not assigned it
- **WHEN** Phi Le taps "Sửa" on level mid's workout of today
- **THEN** Phi Le is asked first, and the workout for level adv stays until Phi Le agrees

#### Scenario: The workout already open
- **GIVEN** Phi Le is changing level mid's workout of today
- **WHEN** Phi Le taps "Sửa" on level mid's workout on the day card
- **THEN** nothing is asked and the changes are still there

## MODIFIED Requirements

### Requirement: The editor opens only for a chosen workout
The leader's workout editor SHALL open only when the leader picks a target (a level or a member) and a day: from the planning view, from a workout on the day, from the day's list of targets, from a lesson in the library or from a member's profile. Looking at a day SHALL only show that day's workouts and SHALL NOT open, change or delete any of them.

#### Scenario: Looking at a day
- **GIVEN** level mid and Đông have workouts today
- **WHEN** Phi Le opens Giao bài and looks at today and then at Friday
- **THEN** each day shows its workouts and no editor opens

#### Scenario: The day's targets
- **WHEN** Phi Le opens the list of targets for a day
- **THEN** it lists the levels that train that day, then the members who train that day, and marks each one that already has a workout that day

#### Scenario: Everyone rests
- **GIVEN** every member rests on Sunday
- **WHEN** Phi Le looks at Sunday
- **THEN** there is no list of targets to assign to
