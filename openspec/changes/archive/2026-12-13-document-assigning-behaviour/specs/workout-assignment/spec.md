## ADDED Requirements

### Requirement: The editor opens only for a chosen workout
The leader's workout editor SHALL open only when the leader picks a target (a level or a member) and a day: from the planning view, from the day's list of targets, from a lesson in the library or from a member's profile. Looking at a day SHALL only show that day's workouts and SHALL NOT open, change or delete any of them.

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

### Requirement: A new workout starts from the last one
A new workout SHALL start from the target's most recent workout and SHALL say where it came from. For a member it SHALL start from their level's workout that day, and from a lesson it SHALL hold the lesson. A target with no earlier workout SHALL start empty, and the editor SHALL say why it cannot assign yet.

#### Scenario: A level's last workout
- **GIVEN** level mid's most recent workout is today's
- **WHEN** Phi Le starts a new workout for level mid on Friday
- **THEN** the editor holds today's exercises and note, and says it is using today's workout

#### Scenario: A personal workout
- **GIVEN** level mid has a workout today and Minh, who is in level mid, has none
- **WHEN** Phi Le starts a personal workout for Minh today
- **THEN** the editor holds level mid's workout of today and says so

#### Scenario: A lesson from the library
- **WHEN** Phi Le assigns the lesson "Leg day" from the library
- **THEN** the editor holds "Leg day" for the first level and day that still need a workout, and says it is using "Leg day"

#### Scenario: Nothing to start from
- **GIVEN** level base has never had a workout
- **WHEN** Phi Le starts a new workout for level base
- **THEN** the editor is empty and its assign button is disabled, with "Chọn ít nhất một bài." under it

### Requirement: An existing workout is edited, not written over
When the leader picks a target that already has a workout on the chosen day, the editor SHALL open that workout for editing instead of writing a new one over it. Saving an edit SHALL replace the workout for the same target and day. Giving the workout being edited to another target SHALL create a new workout for that target and keep the original.

#### Scenario: Picking a target that has a workout
- **GIVEN** level mid has a workout today
- **WHEN** Phi Le, writing a new workout for Minh today, picks level mid instead
- **THEN** the editor shows level mid's workout of today, with its note, as an edit

#### Scenario: Saving an edit
- **GIVEN** Phi Le is editing level mid's workout of today
- **WHEN** Phi Le changes the sets of the first exercise and saves
- **THEN** level mid's only workout today has the new sets

#### Scenario: Giving it to someone else
- **GIVEN** Phi Le is editing level mid's workout of today
- **WHEN** Phi Le gives it to Minh and assigns it
- **THEN** Minh has a personal workout today with those exercises, and level mid's workout is unchanged

### Requirement: Replacing a workout is deliberate
When the leader assigns several days at once, the quick picks of upcoming days SHALL add only the target's training days that have no workout yet. A day that already has a workout for the target SHALL be replaced only when the leader picks that day, and SHALL be named as replaced before the leader assigns.

#### Scenario: Upcoming days without a workout
- **GIVEN** level mid has a workout today, has none on its other training days of the next seven days, and rests on Sunday
- **WHEN** Phi Le picks the days without a workout in the next seven days
- **THEN** those training days are chosen, and today and Sunday are not

#### Scenario: Picking a day that has a workout
- **WHEN** Phi Le also picks today for level mid
- **THEN** the editor says today already has a workout that the new one will replace, before Phi Le assigns

### Requirement: Unsaved work is kept
The workout being written SHALL stay, with its unsaved changes, when the leader looks at another day, opens another tab of Giao bài or leaves for another screen, until the page reloads. The day being looked at SHALL stay too, unless the leader comes back through a link to another day. Days that have passed SHALL drop out of the workout.

#### Scenario: Another day
- **GIVEN** Phi Le is writing a workout for level mid on Friday
- **WHEN** Phi Le looks at Saturday and then assigns
- **THEN** the workout is assigned for Friday

#### Scenario: Another screen
- **GIVEN** Phi Le changed the note of a new workout for level mid and is looking at Saturday
- **WHEN** Phi Le goes to Lịch and comes back to Giao bài
- **THEN** the workout, its changed note and Saturday are all still there

#### Scenario: A link from Lịch
- **GIVEN** Phi Le is writing a workout
- **WHEN** Phi Le comes back to Giao bài through Lịch's link to Monday
- **THEN** Monday is shown and the workout being written is still there

#### Scenario: Days that passed
- **GIVEN** Phi Le is writing a workout for Thursday and Friday
- **WHEN** Phi Le comes back to Giao bài on Friday
- **THEN** the workout is for Friday only

### Requirement: Dropping unsaved work asks first
Opening another workout over unsaved work SHALL ask first, from any starting point, including a lesson or a member from the other tabs. The question SHALL say whether a new workout (not assigned yet) or changes (not saved yet) would be dropped, and SHALL let the leader keep working. Opening the workout already being written, or moving on from a workout with no changes, SHALL NOT ask.

#### Scenario: Changes not saved
- **GIVEN** Phi Le changed the note of level mid's workout of today and has not saved
- **WHEN** Phi Le opens a new workout for level base
- **THEN** Phi Le is asked whether to drop the unsaved changes, and keeping them leaves the editor as it was

#### Scenario: A new workout not assigned
- **GIVEN** Phi Le is writing a new workout for level mid for four days and has not assigned it
- **WHEN** Phi Le opens a new workout for level adv
- **THEN** Phi Le is asked whether to drop the workout for level mid for four days, which stays until Phi Le agrees

#### Scenario: A lesson from the library
- **GIVEN** Phi Le changed a new workout and has not assigned it
- **WHEN** Phi Le assigns the lesson "Leg day" from the library
- **THEN** Phi Le is asked first, and the workout stays until Phi Le agrees

#### Scenario: The same member again
- **GIVEN** Phi Le is changing Đông's personal workout
- **WHEN** Phi Le taps "Giao bài riêng" on Đông's profile
- **THEN** nothing is asked and the changes are still there

#### Scenario: No changes
- **WHEN** Phi Le opens a new workout for level mid and then one for level adv without changing anything
- **THEN** nothing is asked

### Requirement: Deleting a workout
Only the group's leader SHALL delete its workouts, and only from the editor of the assigned workout, after confirming. A new workout, or one being given to another target, SHALL offer nothing to delete. Deleting a member's personal workout SHALL give the member their level's workout for that day again.

#### Scenario: Deleting asks first
- **GIVEN** Phi Le is editing level mid's workout of today
- **WHEN** Phi Le taps delete, then cancels, then taps delete again and confirms
- **THEN** nothing is deleted after cancelling; after confirming the workout is deleted and the editor closes

#### Scenario: Nothing to delete
- **WHEN** Phi Le writes a new workout, or gives level mid's workout of today to Minh
- **THEN** the editor offers no delete

#### Scenario: A personal workout deleted
- **GIVEN** level mid and Đông both have workouts today
- **WHEN** Phi Le deletes Đông's workout
- **THEN** Đông's workout today is level mid's

#### Scenario: Someone else deletes
- **WHEN** Đông, or the leader of another group, tries to delete level mid's workout of today
- **THEN** the workout stays

## MODIFIED Requirements

### Requirement: Resting members do not receive workouts
Members on a planned or confirmed rest day SHALL NOT be counted as receiving that day's level assignment, and assigning only to resting people SHALL be rejected. The editor SHALL say when the chosen target rests on the chosen day before the leader assigns, and a personal workout for a member who rests today SHALL start on their next training day.

#### Scenario: Whole level rests
- **GIVEN** every base member rests on Thursday
- **WHEN** the leader assigns a workout to level base for Thursday
- **THEN** the request is rejected as nobody trains

#### Scenario: The editor says the target rests
- **GIVEN** level base rests today
- **WHEN** Phi Le picks level base for today in the editor
- **THEN** the editor says level base rests on that day and its assign button is disabled until Phi Le picks another day

#### Scenario: Personal workout for a member who rests today
- **GIVEN** Như rests today and trains on Friday
- **WHEN** Phi Le taps "Giao bài riêng" on Như's profile
- **THEN** the editor opens for Như on Friday
