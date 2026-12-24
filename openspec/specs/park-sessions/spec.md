# park-sessions Specification

## Purpose

Organises the group's sessions at the home park: a fixed weekly schedule, extra sessions, attendance and cancellations with a reason.

## Requirements

### Requirement: Fixed weekly schedule
The group SHALL have a fixed schedule (default Tuesday and Thursday at 18:00). Sessions for the next 14 days SHALL exist for every scheduled weekday. Only the leader and the vice lead SHALL change the schedule.

#### Scenario: Sessions are generated ahead
- **GIVEN** the schedule is Tuesday and Thursday at 18:00
- **WHEN** sessions are generated
- **THEN** every Tuesday and Thursday in the next 14 days has exactly one fixed session at 18:00

#### Scenario: Member cannot change the schedule
- **WHEN** a member tries to change the schedule
- **THEN** the change is rejected

#### Scenario: Vice lead changes the fixed schedule
- **GIVEN** Đông is the vice lead
- **WHEN** Đông sets the schedule to Monday and Wednesday at 18:30
- **THEN** sessions for the next 14 days exist on Mondays and Wednesdays at 18:30

### Requirement: Extra sessions
The leader and the vice lead SHALL be able to add a one-off session with a date, time, title and optional plan; dates in the past SHALL be rejected.

#### Scenario: Leader adds a test session
- **WHEN** the leader adds "Test chỉ số" on Sunday at 06:00
- **THEN** the session appears for all members marked as an extra session

#### Scenario: Vice lead adds a session
- **GIVEN** Đông is the vice lead
- **WHEN** Đông adds "Test chỉ số" on Sunday at 06:00
- **THEN** the session appears for all members marked as an extra session

#### Scenario: Member cannot add a session
- **WHEN** Leo, a member, tries to add a session
- **THEN** the request is rejected

### Requirement: Cancellation with a reason
The leader and the vice lead SHALL be able to cancel a session only with a non-empty reason, and to restore it. A cancelled session SHALL stay visible with its reason and SHALL not accept attendance.

#### Scenario: Cancel because of an event
- **WHEN** the leader cancels next Tuesday with the reason "Công viên đóng cửa do có sự kiện"
- **THEN** members see the session as cancelled with that reason

#### Scenario: Cancel without a reason
- **WHEN** the leader cancels a session with an empty reason
- **THEN** the request is rejected

#### Scenario: Vice lead cancels a session with a reason
- **GIVEN** Đông is the vice lead
- **WHEN** Đông cancels next Tuesday's session with the reason "Trời mưa"
- **THEN** members see the session as cancelled with "Trời mưa" and it accepts no attendance

#### Scenario: Vice lead cannot cancel without a reason
- **GIVEN** Đông is the vice lead
- **WHEN** Đông cancels a session with an empty reason
- **THEN** the request is rejected

#### Scenario: Vice lead restores a session
- **GIVEN** Đông is the vice lead and next Tuesday's session is cancelled
- **WHEN** Đông taps `Khôi phục`
- **THEN** the session is open again

#### Scenario: Member cannot cancel a session
- **WHEN** Leo, a member, tries to cancel a session with a reason
- **THEN** the request is rejected

### Requirement: Attendance answers
A member SHALL answer a session with either "going" or "not going"; there SHALL be no "maybe". The list of people going SHALL be visible to the group.

#### Scenario: Going
- **WHEN** Leo answers going
- **THEN** Leo is counted among the people going

### Requirement: Check-in and photos
On the session's day a member SHALL be able to check in. Only members who checked in SHALL be able to add photos to that session.

#### Scenario: Photo without check-in
- **WHEN** a member who did not check in tries to add a photo to a past session
- **THEN** the request is rejected

#### Scenario: Photo after check-in
- **GIVEN** Leo checked in to today's session
- **WHEN** Leo adds a photo from the session card
- **THEN** the photo is uploaded as a photo of that session

### Requirement: Location
The default location SHALL be the group's home park and SHALL NOT be displayed; a session held elsewhere SHALL show its place.

#### Scenario: Session elsewhere
- **WHEN** the leader adds a session with a different place
- **THEN** that place is shown on the session
