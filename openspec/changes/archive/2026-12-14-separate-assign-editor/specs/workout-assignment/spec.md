## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Exercise rows can be moved
**Reason**: The stakeholder, 2026-12-14, about the `↑` `↓` buttons on each row: "tôi thấy nút này không cần thiết, bỏ đi" ("I find these buttons unnecessary, remove them"). This reverses his approval of moving rows earlier the same day.
**Migration**: Rows stay in the order they were added or copied from a lesson or an earlier workout. The units beside each row's numbers stay (requirement "Each exercise row says what its numbers mean"). Tests for "Moving a row up", "The ends of the list" and "A moved row is an unsaved change" are deleted.

### Requirement: Dropping unsaved work asks first
**Reason**: The stakeholder, 2026-12-14: "Bài mới", "Sửa bài" "nên đi vào trong, tách khỏi sceen này, khi nào ấn "Giao bài" sẽ back ra màn giao bài." On its own screen, the editor leaves no plan cell, day, lesson or member to tap, so no other workout can be opened over unsaved work.
**Migration**: The question about dropping work (new workout not assigned, or changes not saved, and a way to keep working) now belongs to going back, in "Closing or copying over unsaved work asks first". Tests for its scenarios are deleted or rewritten as going-back tests.

### Requirement: Unsaved work is kept
**Reason**: Replaced by "Unsaved work survives another screen". The stakeholder, 2026-12-14, wants "Bài mới" and "Sửa bài" "tách khỏi sceen này", so tapping T6 18 shows no editor. The leader can no longer look at another day while writing a workout, so its scenario "Another day" cannot happen.
**Migration**: The workout being written still survives another screen until the page reloads, and the editor screen comes back with it. The test for "Another day" is deleted; the others move to the new requirement.

### Requirement: Each workout of the day can be edited
**Reason**: Replaced by "Each workout of the day opens for editing". With the editor on its own screen (stakeholder, 2026-12-14: "tách khỏi sceen này"), the day card and the editor are never shown together, so "Another workout is being written" and "The workout already open" cannot happen.
**Migration**: `Sửa` on each workout still opens it, now on the editor screen. The tests for the two scenarios are deleted; the others move to the new requirement.
