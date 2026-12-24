# challenges Specification

## Purpose

Keeps the group motivated with challenges: cumulative totals, improvement, consistency and commitment challenges with a minimum rate, a penalty and private before/after photos.

## Requirements

### Requirement: Challenge types and ranking
A challenge SHALL be one of total, progress, consistency or commit, with start and end dates. Rankings SHALL order participants by total value, percentage improvement, days, or commitment rate respectively.

#### Scenario: Progress ranking
- **GIVEN** Vy improved dead hang from 25s to 41s and Phi Le from 95s to 118s
- **WHEN** the progress challenge is ranked
- **THEN** Vy ranks above Phi Le

### Requirement: Commitment progress
For a commit challenge, a participant's rate SHALL be check-in days divided by elapsed days (today counts only once checked in). The system SHALL report days done, days needed (minimum rate × total days, rounded up), days left and whether reaching the minimum is still possible.

#### Scenario: Core 30 ngày
- **GIVEN** a 30-day commit challenge with a 75% minimum
- **WHEN** a participant asks for their progress
- **THEN** days needed is 23

#### Scenario: Minimum no longer reachable
- **GIVEN** 10 days remain and a participant has 12 of 23 days
- **WHEN** they check their progress
- **THEN** the system reports that the minimum can no longer be reached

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

### Requirement: Photo privacy
Commit-challenge photos SHALL be readable only by their owner, the leader and the vice lead (Q6) and SHALL never appear in the feed. The join section SHALL say `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and the before-photo button `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem`.

#### Scenario: Another member reads a photo
- **WHEN** a member requests another participant's before photo
- **THEN** access is denied

#### Scenario: Vice lead sees commitment photos
- **GIVEN** Đông is the vice lead and Leo joined "Core 30 ngày" with a before photo
- **WHEN** Đông reads the challenge's participant photos
- **THEN** Đông gets Leo's before photo

#### Scenario: A member still sees only their own commitment photos
- **GIVEN** Đông is the vice lead and Leo and Becky joined "Core 30 ngày" with before photos
- **WHEN** Becky, a member, reads the challenge's participant photos
- **THEN** Becky gets only her own

#### Scenario: Join section names who sees the photos
- **GIVEN** Leo has not joined the commit challenge "Core 30 ngày"
- **WHEN** Leo opens it
- **THEN** it reads `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and the photo button `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem`

### Requirement: One check-in per day
A participant SHALL check in to a commit challenge at most once per day, only between its start and end.

#### Scenario: Second check-in
- **WHEN** a participant checks in twice on the same day
- **THEN** the day is counted once

#### Scenario: Check in from the challenge card
- **GIVEN** Leo takes part in "Core 30 ngày" and has not checked in today
- **WHEN** Leo taps the check-in button on the challenge
- **THEN** today is counted for Leo and the button shows that today is done

### Requirement: Result and penalty
After the end date, participants below the minimum SHALL be marked as penalised with the challenge's penalty text.

#### Scenario: Below minimum at the end
- **GIVEN** a participant finished with 20 of 30 days and a minimum of 23
- **WHEN** the challenge has ended
- **THEN** the participant is marked as penalised

### Requirement: Creating challenges
Only the leader and the vice lead SHALL create a challenge, giving its name, type and dates; a commit challenge also takes a minimum rate (default 75%) and a penalty, and a total challenge a target.

#### Scenario: Create Core 30 ngày
- **WHEN** the leader creates a commit challenge "Core 30 ngày" from 1 to 30 December with a 75% minimum and a penalty
- **THEN** the challenge is saved with those values and members can see it

#### Scenario: Vice lead creates a challenge
- **GIVEN** Đông is the vice lead
- **WHEN** Đông creates a commit challenge "Core 30 ngày" from 1 to 30 December with a 75% minimum and a penalty
- **THEN** the challenge is saved with those values and members can see it

#### Scenario: Member cannot create a challenge
- **WHEN** Leo, a member, tries to create a challenge
- **THEN** the request is rejected

### Requirement: Check-in day grid
On a joined commit or consistency challenge the page SHALL show one cell per challenge day, start to end, in date order, named `Ngày {n}, {dd/mm}: {state}`. The state SHALL be `đã check-in`, `không check-in` (a past day without a check-in, days before joining included, as the rate counts them), `hôm nay, chưa check-in`, `hôm nay, đã check-in` or `chưa tới`.

#### Scenario: One cell per challenge day
- **GIVEN** Đông has joined "Thử thách 23 ngày", which runs 23 days
- **WHEN** Đông opens the challenge
- **THEN** the grid shows 23 cells whose accessible names run from `Ngày 1` to `Ngày 23` in date order

#### Scenario: Checked-in days and missed days
- **GIVEN** "Thử thách 23 ngày" started 13 days ago, Đông checked in on days 1 to 12 and not yesterday (day 13)
- **WHEN** Đông opens the challenge
- **THEN** cells 1 to 12 read `đã check-in` and cell 13 reads `không check-in`

#### Scenario: Today before check-in and upcoming days
- **GIVEN** today is day 14 of "Thử thách 23 ngày" and Đông has not checked in today
- **WHEN** Đông opens the challenge
- **THEN** cell 14 reads `hôm nay, chưa check-in` and cells 15 to 23 read `chưa tới`

#### Scenario: Checked cells match the day count
- **GIVEN** Nhật has 2 check-ins in "Core 30 ngày", which runs 30 days with a 75% minimum
- **WHEN** Nhật opens the challenge
- **THEN** the grid has 30 cells, exactly 2 read `đã check-in` and the progress line reads `2/23 ngày cần đạt`

#### Scenario: Days before joining show as missed
- **GIVEN** a 30-day commit challenge started two days ago and Leo joins it today
- **WHEN** Leo opens the challenge
- **THEN** cells 1 and 2 read `không check-in` and cell 3 reads `hôm nay, chưa check-in`

#### Scenario: Upcoming challenge has no today cell
- **GIVEN** Leo has joined a commit challenge that starts tomorrow
- **WHEN** Leo opens the challenge
- **THEN** every cell reads `chưa tới`

#### Scenario: Ended challenge has no today cell
- **GIVEN** a 30-day commit challenge ended yesterday and Leo checked in on 20 of its days
- **WHEN** Leo opens the challenge
- **THEN** 20 cells read `đã check-in`, 10 read `không check-in` and none reads `hôm nay, chưa check-in` or `hôm nay, đã check-in`

#### Scenario: Today follows Vietnam time
- **GIVEN** it is 00:30 on a day of "Core 30 ngày" in Asia/Ho_Chi_Minh (still the previous day in UTC) and Đông has joined
- **WHEN** Đông opens the challenge
- **THEN** the cell of the Vietnam date reads `hôm nay, chưa check-in`

### Requirement: Check-in grid on the card
The grid SHALL sit after the status pill (commit only) and before the summary line, which comes before `Check-in hôm nay`. While the days load the card SHALL show `Đang tải ngày check-in…`; if loading fails it SHALL show an alert with the error text and keep the pill, the line and `Check-in hôm nay` usable. The grid SHALL appear right after joining, without a reload.

#### Scenario: Card order is pill, grid, line, button
- **GIVEN** Đông has joined "Core 30 ngày" and has not checked in today
- **WHEN** Đông opens the challenge
- **THEN** the status pill, the grid, the line `0/23 ngày cần đạt · còn 28 ngày` and `Check-in hôm nay` appear in that order

#### Scenario: Grid shows a loading text
- **GIVEN** Đông has joined "Core 30 ngày" and the check-in days have not loaded yet
- **WHEN** Đông opens the challenge
- **THEN** `Đang tải ngày check-in…` is shown where the grid will be

#### Scenario: Grid load failure keeps check-in usable
- **GIVEN** Đông has joined "Core 30 ngày" and loading the check-in days fails
- **WHEN** Đông opens the challenge
- **THEN** an alert shows the error text, no grid is shown, and the status pill, the progress line and `Check-in hôm nay` are shown and `Check-in hôm nay` can be tapped

#### Scenario: Grid appears right after joining
- **GIVEN** Becky has not joined "Core 30 ngày", which started two days ago
- **WHEN** Becky joins with a before photo
- **THEN** without a reload the grid shows 30 cells, cells 1 and 2 read `không check-in` and cell 3 reads `hôm nay, chưa check-in`

### Requirement: Check-in updates the grid
Checking in with `Check-in hôm nay` SHALL turn today's cell to `hôm nay, đã check-in`, and the state SHALL survive a reload. A failed check-in SHALL leave today's cell unchecked, show an alert with the error text and let the member tap `Check-in hôm nay` again.

#### Scenario: Check-in marks today in the grid
- **GIVEN** Đông takes part in "Core 30 ngày" and has not checked in today
- **WHEN** Đông taps `Check-in hôm nay`
- **THEN** cell 3 reads `hôm nay, đã check-in` and the button is replaced by `Hôm nay đã check-in`

#### Scenario: Checked-in today survives reload
- **GIVEN** Đông checked in to "Core 30 ngày" today
- **WHEN** Đông reloads the page and opens the challenge again
- **THEN** cell 3 reads `hôm nay, đã check-in`

#### Scenario: Failed check-in leaves today unchecked
- **GIVEN** Đông takes part in "Core 30 ngày", has not checked in today, and the check-in request fails
- **WHEN** Đông taps `Check-in hôm nay`
- **THEN** cell 3 still reads `hôm nay, chưa check-in`, an alert shows the error text and `Check-in hôm nay` can be tapped again

### Requirement: Check-in grid is read-only and personal
Grid cells SHALL NOT be buttons: tapping one SHALL NOT check in, undo a check-in or check in for a past day. The grid SHALL show only the viewer's own check-ins, and SHALL NOT appear for anyone who has not joined the challenge, the leader and the vice lead included.

#### Scenario: Tapping a past cell checks in nothing
- **GIVEN** Đông missed yesterday in "Thử thách 23 ngày"
- **WHEN** Đông taps yesterday's cell
- **THEN** the cell is not a button, no check-in is recorded and the cell still reads `không check-in`

#### Scenario: Grid shows only my own days
- **GIVEN** Nhật checked in to "Core 30 ngày" yesterday and Đông did not
- **WHEN** Đông opens the challenge
- **THEN** cell 2 reads `không check-in`

#### Scenario: Member who has not joined sees no grid
- **GIVEN** Becky has not joined "Core 30 ngày"
- **WHEN** Becky opens the challenge
- **THEN** no check-in grid is shown and the join section is shown

#### Scenario: Leader who has not joined sees no grid
- **GIVEN** Phi Le has not joined "Thử thách 23 ngày"
- **WHEN** Phi Le opens the challenge
- **THEN** no check-in grid is shown

#### Scenario: Vice lead who has not joined sees no grid
- **GIVEN** Becky is the vice lead and has not joined "Thử thách 23 ngày"
- **WHEN** Becky opens the challenge
- **THEN** no check-in grid is shown

### Requirement: Grid on commit and consistency challenges
The check-in grid SHALL appear on commit and consistency challenges; total and progress challenges SHALL show none. On a commit challenge the grid SHALL replace the progress bar and its minimum marker, and the status pill and the line `x/y ngày cần đạt · còn n ngày` SHALL stay. On a consistency challenge the summary line SHALL read `{x}/{target} ngày`. Leaving a consistency challenge SHALL hide the grid; rejoining SHALL keep earlier check-ins, and days while away SHALL read `không check-in`.

#### Scenario: Consistency challenge shows the grid
- **GIVEN** Leo has joined a running 30-day consistency challenge with a target of 26 days that started four days ago, and checked in on days 1 and 3
- **WHEN** Leo opens the challenge
- **THEN** the grid has 30 cells, cells 1 and 3 read `đã check-in`, cells 2 and 4 read `không check-in`, cell 5 reads `hôm nay, chưa check-in` and `Check-in hôm nay` is shown

#### Scenario: Consistency summary line shows the target
- **GIVEN** Leo has joined a running 30-day consistency challenge with a target of 26 days, checked in on days 1 and 3 and not today
- **WHEN** Leo opens the challenge
- **THEN** the grid, the line `2/26 ngày` and `Check-in hôm nay` appear in that order, with no status pill

#### Scenario: Leaving a consistency challenge hides the grid
- **GIVEN** Leo has joined a running consistency challenge
- **WHEN** Leo taps `Rời challenge`
- **THEN** no check-in grid is shown and the join section is shown

#### Scenario: Rejoining keeps earlier check-ins
- **GIVEN** in a running consistency challenge Leo checked in on days 1 and 2, left on day 2 and rejoins on day 5
- **WHEN** Leo opens the challenge
- **THEN** cells 1 and 2 read `đã check-in`, cells 3 and 4 read `không check-in` and cell 5 reads `hôm nay, chưa check-in`

#### Scenario: Total challenge shows no grid
- **GIVEN** Leo has joined a running total challenge
- **WHEN** Leo opens the challenge
- **THEN** no check-in grid is shown

#### Scenario: Progress challenge shows no grid
- **GIVEN** Leo has joined a running progress challenge
- **WHEN** Leo opens the challenge
- **THEN** no check-in grid is shown

#### Scenario: Grid replaces the progress bar
- **GIVEN** Đông has joined "Thử thách 23 ngày"
- **WHEN** Đông opens the challenge
- **THEN** the grid is shown, no progress bar or minimum marker is shown, and the pill `Không thể đạt 96%` and the line `12/23 ngày cần đạt · còn 10 ngày` are shown

### Requirement: Consistency challenge target
The leader SHALL give every new consistency challenge a target number of days, a whole number greater than 0; a consistency challenge without one SHALL NOT be created. A consistency challenge created before this rule without a target SHALL show the summary line `{x} ngày đã check-in` (proposed default, for the SA to confirm).

#### Scenario: Create form asks for a consistency target
- **GIVEN** the leader picks the type `Chăm chỉ (số ngày)` in the create form
- **WHEN** the target field `Mục tiêu (số ngày)` is empty, 0 or not a whole number
- **THEN** `Tạo challenge` cannot be tapped

#### Scenario: Create consistency challenge with a target
- **WHEN** the leader creates a consistency challenge "Không bỏ buổi" over 31 days with the target 26
- **THEN** the challenge is saved with the target 26 and its joined members see the line `0/26 ngày`

#### Scenario: Consistency challenge without a target is rejected
- **WHEN** a consistency challenge is sent to the database without a target, or with a target of 0 or 2.5
- **THEN** the request is rejected and no challenge is saved

#### Scenario: Old consistency challenge without a target
- **GIVEN** Leo has joined a running consistency challenge created before this change with no target, and has checked in on 2 days
- **WHEN** Leo opens the challenge
- **THEN** the grid is shown and the summary line reads `2 ngày đã check-in`
