## MODIFIED Requirements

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
