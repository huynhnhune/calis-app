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

### Requirement: The editor opens only for a chosen workout
The leader's workout editor SHALL open only when the leader picks a target (a level or a member) and a day: from a plan cell, from a workout on the day, from the day's list of targets, from a lesson in the library or from a member's profile. Looking at a day, including tapping the day itself in the planning view, SHALL only show that day's workouts and SHALL NOT open, change or delete any of them.

#### Scenario: Looking at a day
- **GIVEN** level mid and Đông have workouts today
- **WHEN** Phi Le opens Giao bài and looks at today and then at Friday
- **THEN** each day shows its workouts and no editor opens

#### Scenario: Tapping a day in the plan
- **GIVEN** level mid has a workout on Friday 18
- **WHEN** Phi Le taps "T6 18" in the plan's row of days
- **THEN** the day card shows Friday 18 with level mid's workout, and neither "Bài mới" nor "Sửa bài" is on the screen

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

### Requirement: Deleting a workout
Only the group's leader SHALL delete its workouts, and only from the editor of the assigned workout, after confirming. A new workout, or one being given to another target, SHALL offer nothing to delete. Deleting a member's personal workout SHALL give the member their level's workout for that day again.

#### Scenario: Deleting asks first
- **GIVEN** Phi Le is editing level mid's workout of today
- **WHEN** Phi Le taps delete, then cancels, then taps delete again and confirms
- **THEN** nothing is deleted after cancelling; after confirming the workout is deleted and Giao bài shows today, saying the workout was deleted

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
Going back from the editor with unsaved work SHALL ask first. The question SHALL say whether a new workout (not assigned yet) or changes (not saved yet) would be dropped, and SHALL let the leader keep working. Going back from a workout with no changes SHALL NOT ask. Copying a lesson or an earlier workout SHALL ask first when the rows or the note were changed by hand since the workout opened or since the last copy, and SHALL NOT ask otherwise.

#### Scenario: Closing a new workout not assigned
- **GIVEN** Phi Le is writing a new workout for level mid for four days and has not assigned it
- **WHEN** Phi Le goes back
- **THEN** Phi Le is asked whether to drop the workout for level mid for four days, and keeping it leaves the editor screen as it was

#### Scenario: Closing changes not saved
- **GIVEN** Phi Le changed the sets of the first exercise of level mid's workout of today and has not saved
- **WHEN** Phi Le goes back and agrees to drop the changes
- **THEN** Giao bài is shown and level mid's workout of today is unchanged

#### Scenario: Closing an untouched workout
- **WHEN** Phi Le opens a new workout for level mid and goes back without changing anything
- **THEN** nothing is asked and Giao bài is shown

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

### Requirement: The editor is a screen of its own
The leader's workout editor (`Bài mới` or `Sửa bài`) SHALL open as a screen of its own, in place of the Giao bài screen, from every way in. While it is open, the plan, the day's workouts and the tabs Giao bài · Thư viện · Thành viên SHALL NOT be shown. The Giao bài screen SHALL never show the editor below the plan or a day.

#### Scenario: A plan cell opens the editor screen
- **GIVEN** level mid has no workout on Friday 18
- **WHEN** Phi Le taps the `+` cell of level mid under "T6 18"
- **THEN** the editor screen shows a new workout for level mid on Friday 18, and neither the plan nor the day card is shown

#### Scenario: A day's edit opens the editor screen
- **GIVEN** level mid has a workout today
- **WHEN** Phi Le taps "Sửa" on level mid's workout
- **THEN** the editor screen shows "Sửa bài" for level mid's workout of today, and neither the plan nor the day card is shown

#### Scenario: The day's select opens the editor screen
- **GIVEN** Minh trains today and has no personal workout
- **WHEN** Phi Le picks Minh in the day card's "+ Giao bài cho…"
- **THEN** the editor screen shows a new personal workout for Minh today

#### Scenario: A lesson opens the editor screen
- **WHEN** Phi Le taps "Giao bài này" on the lesson "Leg day" in Thư viện
- **THEN** the editor screen shows a workout holding "Leg day", and neither the lesson list nor the tabs are shown

#### Scenario: A member opens the editor screen
- **GIVEN** Đông trains today and has no personal workout
- **WHEN** Phi Le taps "Giao bài riêng" on Đông's profile
- **THEN** the editor screen shows a new personal workout for Đông, and neither the profile nor the tabs are shown

### Requirement: Assigning goes back to Giao bài
When the leader assigns, saves or deletes from the editor screen, the app SHALL go back to the Giao bài screen, whatever way the editor was opened. Giao bài SHALL show the workout's first day when that day is in the plan's seven days, and otherwise the day the leader was looking at, and SHALL say what was done. When assigning or saving fails, the editor SHALL stay open with the work and the reason.

#### Scenario: Assigning goes back to the day
- **GIVEN** Phi Le is looking at today and opened a new workout for level mid on Friday 18 from the plan
- **WHEN** Phi Le picks an exercise and taps "Giao bài"
- **THEN** Giao bài shows Friday 18 with level mid's new workout, says it was assigned to level mid, and no editor is shown

#### Scenario: Saving goes back to the day
- **GIVEN** Phi Le is editing level mid's workout of today
- **WHEN** Phi Le changes the sets of the first exercise and taps "Lưu thay đổi"
- **THEN** Giao bài shows today with the new sets and says level mid's workout was saved

#### Scenario: A lesson assigned goes back to Giao bài
- **GIVEN** Phi Le opened the lesson "Leg day" from Thư viện in the editor
- **WHEN** Phi Le assigns it
- **THEN** the Giao bài tab is shown, not Thư viện, with the workout's day and that it was assigned

#### Scenario: Assigning beyond the plan's week
- **GIVEN** Phi Le is looking at today and writes a workout for level mid only for a day ten days ahead
- **WHEN** Phi Le assigns it
- **THEN** Giao bài shows today and says the workout was assigned

#### Scenario: A failed assign stays in the editor
- **GIVEN** Phi Le is writing a new workout for level mid on Friday 18
- **WHEN** the assign is rejected
- **THEN** the editor screen stays with the rows and note as they were, and shows the reason

### Requirement: Going back from the editor
The editor screen SHALL have a back control that leaves without assigning, saving or deleting. It SHALL return to where the editor was opened from: the Giao bài screen showing the day the leader was looking at, the lesson list of Thư viện, or the member's profile in Thành viên.

#### Scenario: Back to the day looked at
- **GIVEN** Phi Le is looking at Friday 18 and opened level mid's workout of that day without changing it
- **WHEN** Phi Le goes back
- **THEN** nothing is asked, Giao bài shows Friday 18, and level mid's workout is unchanged

#### Scenario: Back to the library
- **GIVEN** Phi Le tapped "Giao bài này" on the lesson "Leg day" and changed nothing
- **WHEN** Phi Le goes back
- **THEN** nothing is asked, Thư viện's lesson list is shown, and nothing is assigned

#### Scenario: Back to the member
- **GIVEN** Phi Le tapped "Giao bài riêng" on Đông's profile and changed nothing
- **WHEN** Phi Le goes back
- **THEN** nothing is asked, Đông's profile is shown, and nothing is assigned

### Requirement: Unsaved work survives another screen
The workout being written SHALL stay, with its unsaved changes, when the leader leaves the editor screen for another screen without going back or assigning, until the page reloads; coming back to Giao bài SHALL show the editor screen again. The day Giao bài shows SHALL stay too, unless the leader comes back through a link to another day. Days that have passed SHALL drop out of the workout.

#### Scenario: Another screen
- **GIVEN** Phi Le changed the note of a new workout for level mid
- **WHEN** Phi Le goes to Lịch and comes back to Giao bài
- **THEN** the editor screen shows the workout with its changed note

#### Scenario: A link from Lịch
- **GIVEN** Phi Le is writing a workout and goes to Lịch
- **WHEN** Phi Le comes back to Giao bài through Lịch's link to Monday
- **THEN** the editor screen shows the workout being written, and going back from it shows Monday

#### Scenario: The day looked at stays
- **GIVEN** no workout is being written and Phi Le is looking at Saturday
- **WHEN** Phi Le goes to Lịch and comes back to Giao bài
- **THEN** Giao bài shows Saturday and no editor

#### Scenario: Days that passed
- **GIVEN** Phi Le is writing a workout for Thursday and Friday
- **WHEN** Phi Le comes back to Giao bài on Friday
- **THEN** the workout is for Friday only

#### Scenario: Reloading drops the workout
- **GIVEN** Phi Le is writing a new workout for level mid and has not assigned it
- **WHEN** the page reloads
- **THEN** Giao bài shows no editor and the workout is gone

### Requirement: Each workout of the day opens for editing
Each workout shown for a day SHALL have `Sửa`, which opens the editor screen with that workout for the same target and day, as picking that target in the day's list of targets does. The day's workouts SHALL offer no delete: deleting stays in the editor.

#### Scenario: Every workout has its edit
- **GIVEN** level mid and Đông have workouts today
- **WHEN** Phi Le looks at today
- **THEN** each of the two workouts has "Sửa", neither offers a delete, and no editor opens

#### Scenario: A level's workout
- **GIVEN** level mid has a workout today
- **WHEN** Phi Le taps "Sửa" on level mid's workout
- **THEN** the editor screen shows level mid's workout of today, with its note, as an edit

#### Scenario: A personal workout
- **GIVEN** Đông has a personal workout today
- **WHEN** Phi Le taps "Sửa" on Đông's workout, changes the sets of the first exercise and saves
- **THEN** Đông's workout today has the new sets, and level mid's workout is unchanged

#### Scenario: Assigned by mistake
- **GIVEN** Phi Le gave Minh, who is in level mid, a personal workout today by mistake
- **WHEN** Phi Le taps "Sửa" on Minh's workout, then deletes it and confirms
- **THEN** Minh's workout today is level mid's again
