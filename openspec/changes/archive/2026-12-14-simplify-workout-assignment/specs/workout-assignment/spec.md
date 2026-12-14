## MODIFIED Requirements

### Requirement: Resting members do not receive workouts
Members on a planned or confirmed rest day SHALL NOT be counted as receiving that day's level assignment, and assigning only to resting people SHALL be rejected. The editor SHALL say when the chosen target rests on the chosen day before the leader assigns, and a personal workout for a member who rests today SHALL start on their next training day. In the editor's list of targets, a level with nobody training on the chosen day SHALL be marked as resting, as a resting member is.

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

#### Scenario: A resting level is marked before it is picked
- **GIVEN** level base rests today and level mid trains today
- **WHEN** Phi Le writes a workout for today and opens "Giao cho"
- **THEN** level base reads "· nghỉ" and level mid does not

### Requirement: The editor opens only for a chosen workout
The leader's workout editor SHALL open only when the leader picks a target (a level or a member) and a day: from the planning view, from a workout on the day, from the day's list of targets, from a lesson in the library or from a member's profile. Looking at a day, including tapping the day itself in the planning view, SHALL only show that day's workouts and SHALL NOT open, change or delete any of them.

#### Scenario: Looking at a day
- **GIVEN** level mid and Đông have workouts today
- **WHEN** Phi Le opens Giao bài and looks at today and then at Friday
- **THEN** each day shows its workouts and no editor opens

#### Scenario: Tapping a day in the plan
- **GIVEN** no workout is being written and level mid has no workout on Thursday 17
- **WHEN** Phi Le taps "T5 17" in the plan's row of days
- **THEN** the day card shows Thursday 17 and no editor opens

#### Scenario: The day's targets
- **WHEN** Phi Le opens the list of targets for a day
- **THEN** it lists the levels that train that day, then the members who train that day, and marks each one that already has a workout that day

#### Scenario: Everyone rests
- **GIVEN** every member rests on Sunday
- **WHEN** Phi Le looks at Sunday
- **THEN** there is no list of targets to assign to

## ADDED Requirements

### Requirement: A new workout starts empty
A new workout SHALL start empty, with no exercise picked and no note, whatever the way in, and SHALL name no source. The leader fills it by picking exercises or by choosing a lesson or an earlier workout to copy; only after a copy SHALL the editor say what it is using. "Giao bài này" on a lesson is such a choice, so the editor holds that lesson. Until one exercise is picked, the assign button SHALL be disabled with its reason under it.

#### Scenario: A level's new workout starts empty
- **GIVEN** level mid's most recent workout is today's
- **WHEN** Phi Le starts a new workout for level mid on Friday
- **THEN** the editor has no exercise picked and no note, names no source, and its assign button is disabled with "Chọn ít nhất một bài." under it

#### Scenario: A personal new workout starts empty
- **GIVEN** level mid has a workout today and Minh, who is in level mid, has none
- **WHEN** Phi Le starts a personal workout for Minh today
- **THEN** the editor has no exercise picked and no note, and names no source

#### Scenario: Copying says where it came from
- **GIVEN** Phi Le started a new workout for level mid on Friday
- **WHEN** Phi Le chooses to copy level mid's workout of today
- **THEN** the editor holds today's exercises and note, and says it is using today's workout

#### Scenario: A lesson chosen in the library
- **WHEN** Phi Le assigns the lesson "Leg day" from the library
- **THEN** the editor holds "Leg day" for the first level and day that still need a workout, and says it is using "Leg day"

#### Scenario: An empty workout cannot be assigned
- **GIVEN** level base has never had a workout
- **WHEN** Phi Le starts a new workout for level base
- **THEN** the editor is empty and its assign button is disabled, with "Chọn ít nhất một bài." under it

### Requirement: Closing or copying over unsaved work asks first
Closing the editor with unsaved work SHALL ask first, with the same question as opening another workout over it. Copying a lesson or an earlier workout SHALL ask first when the leader changed the rows or the note by hand since the workout opened or since the last copy, and SHALL NOT ask otherwise. Closing a workout with no changes SHALL NOT ask.

#### Scenario: Closing a new workout not assigned
- **GIVEN** Phi Le is writing a new workout for level mid for four days and has not assigned it
- **WHEN** Phi Le closes the editor
- **THEN** Phi Le is asked whether to drop the workout for level mid for four days, and keeping it leaves the editor as it was

#### Scenario: Closing changes not saved
- **GIVEN** Phi Le changed the sets of the first exercise of level mid's workout of today and has not saved
- **WHEN** Phi Le closes the editor and agrees to drop the changes
- **THEN** the editor closes and level mid's workout of today is unchanged

#### Scenario: Closing an untouched workout
- **WHEN** Phi Le opens a new workout for level mid and closes the editor without changing anything
- **THEN** nothing is asked and the editor closes

#### Scenario: Copying over rows changed by hand
- **GIVEN** Phi Le changed the sets of the first exercise of a new workout for level mid
- **WHEN** Phi Le copies the lesson "Leg day" into it
- **THEN** Phi Le is asked first, keeping the work leaves the rows and note as they were, and agreeing fills the editor with "Leg day"

#### Scenario: Copying over an earlier copy
- **GIVEN** Phi Le copied the lesson "Leg day" into a new workout and changed nothing after it
- **WHEN** Phi Le copies level mid's workout of Monday into it
- **THEN** nothing is asked and the editor holds Monday's workout and says so

### Requirement: Each exercise row says what its numbers mean
Each exercise row in the editor SHALL show, in words beside its numbers, what each number counts: sets and reps for an exercise counted in reps, sets and seconds for a timed exercise, and rounds for a combo. The words SHALL follow the exercise picked in the row. A number that is not a whole number above zero SHALL be marked on its own row, and the reason under the disabled assign button SHALL name that row's exercise.

#### Scenario: A row counted in reps
- **WHEN** Phi Le picks "Push-up" in a row of the editor
- **THEN** the row shows its first number as sets and its second as reps

#### Scenario: A timed row
- **WHEN** Phi Le changes a row from "Push-up" to "Plank"
- **THEN** the row shows its first number as sets and its second as seconds

#### Scenario: A combo row
- **WHEN** Phi Le picks the combo "5md" in a row
- **THEN** the row shows one number, as rounds

#### Scenario: A wrong number is pointed at
- **GIVEN** a new workout with "Pull-up" in row 1 and "Plank" in row 2
- **WHEN** Phi Le clears the seconds of row 2
- **THEN** only row 2 is marked, the assign button is disabled, and the reason under it names "Plank"

### Requirement: Exercise rows can be moved
The leader SHALL be able to move an exercise row in the editor one place up or down. The first row SHALL NOT move up and the last row SHALL NOT move down. A moved row SHALL keep its exercise and numbers, the workout SHALL be assigned in the order shown, and moving a row SHALL count as an unsaved change.

#### Scenario: Moving a row up
- **GIVEN** a new workout with "Pull-up" in row 1 and "Khởi động cổ tay" in row 2
- **WHEN** Phi Le moves row 2 up and assigns
- **THEN** the workout is assigned with "Khởi động cổ tay" first and "Pull-up" second, each with its own numbers

#### Scenario: The ends of the list
- **GIVEN** a workout with three exercise rows
- **WHEN** Phi Le looks at the rows
- **THEN** row 1 cannot move up, row 3 cannot move down, and every other move is offered

#### Scenario: A moved row is an unsaved change
- **GIVEN** Phi Le opened level mid's workout of today and moved its second row up
- **WHEN** Phi Le closes the editor
- **THEN** Phi Le is asked whether to drop the unsaved changes

## REMOVED Requirements

### Requirement: A new workout starts from the last one
**Reason**: The stakeholder asked on 2026-12-14 that the editor pick no workout by default, so that Phi Le chooses it himself ("giao diện giao bài không chọn mặc định bài nào để anh Phi Lê tự chọn"). Starting from the target's last workout, or from the level's workout for a member, filled the editor with a workout he had not chosen.
**Migration**: Replaced by "A new workout starts empty". The leader copies a lesson or an earlier workout himself, and the editor names what it is using only after that copy. "Giao bài này" on a lesson still holds that lesson. Tests named "A level's last workout", "A personal workout" and "Nothing to start from" are rewritten as "A level's new workout starts empty", "A personal new workout starts empty", "Copying says where it came from" and "An empty workout cannot be assigned".
