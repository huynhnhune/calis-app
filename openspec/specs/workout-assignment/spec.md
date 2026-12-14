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
