## ADDED Requirements

### Requirement: Consistency target within the challenge's days
A consistency challenge's target SHALL NOT be larger than its number of days, start and end included; equal SHALL be allowed. The create and edit forms SHALL disable their save button and show `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).` The database SHALL refuse with `Mục tiêu không được lớn hơn số ngày của challenge.` On edit the rule SHALL apply only when the type, the target, the start or the end changes.

#### Scenario: Create form refuses a target above the days
- **GIVEN** the leader picks `Chăm chỉ (số ngày)` in the create form with a start and an end 31 days apart, both included
- **WHEN** `Mục tiêu (số ngày)` is 32
- **THEN** `Tạo challenge` cannot be tapped and `Mục tiêu không được lớn hơn số ngày của challenge (31 ngày).` is shown

#### Scenario: Target equal to the days is allowed
- **WHEN** the leader creates a consistency challenge over 31 days with the target 31
- **THEN** the challenge is saved with the target 31

#### Scenario: Edit form refuses a shorter end below the target
- **GIVEN** an upcoming consistency challenge runs 31 days with the target 26
- **WHEN** Phi Le sets its end so it runs 20 days in `Sửa challenge`
- **THEN** `Lưu thay đổi` cannot be tapped and `Mục tiêu không được lớn hơn số ngày của challenge (20 ngày).` is shown

#### Scenario: Database refuses a target above the days
- **WHEN** a consistency challenge over 31 days with the target 40 is sent to the database, or a new target of 40 for an upcoming 31-day consistency challenge
- **THEN** the request is refused with `Mục tiêu không được lớn hơn số ngày của challenge.` and nothing is saved

#### Scenario: Older challenge with a larger target keeps it
- **GIVEN** a running consistency challenge created before this change runs 30 days with the target 35
- **WHEN** Phi Le changes only its name and taps `Lưu thay đổi`
- **THEN** the new name is saved and the target is still 35

### Requirement: Commit type name
The type select of the create and edit forms SHALL name the commit type `Cam kết (ảnh trước/sau)`.

#### Scenario: Commit type reads Cam kết (ảnh trước/sau)
- **WHEN** the leader opens the create form or `Sửa challenge` on an upcoming challenge nobody has joined
- **THEN** the type select offers `Cam kết (ảnh trước/sau)` and no option reads `Cam kết (tỉ lệ tối thiểu, ảnh trước/sau)`

### Requirement: Leaving asks first
`Rời challenge` SHALL open a dialog `Rời challenge này?` with `Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.` and the buttons `Thôi` and `Xác nhận rời`. Only `Xác nhận rời` SHALL leave, with one request however often it is tapped. A refused leave SHALL keep the dialog open with the error text.

#### Scenario: Rời challenge asks first
- **GIVEN** Leo has joined the running "Chăm chỉ 30 ngày"
- **WHEN** Leo taps `Rời challenge`
- **THEN** the dialog `Rời challenge này?` shows the body sentence with `Thôi` and `Xác nhận rời`, and Leo is still a participant

#### Scenario: Thôi keeps the participation
- **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo
- **WHEN** Leo taps `Thôi`
- **THEN** the dialog closes, Leo is still a participant and `Rời challenge` is shown

#### Scenario: Double tap on Xác nhận rời sends one request
- **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo
- **WHEN** Leo taps `Xác nhận rời` twice quickly
- **THEN** one leave request is sent and the join section is shown

#### Scenario: Leave error stays in the dialog
- **GIVEN** the leave dialog of "Chăm chỉ 30 ngày" is open for Leo and the challenge was cancelled meanwhile
- **WHEN** Leo taps `Xác nhận rời`
- **THEN** the dialog stays open with `Challenge đã hủy nên không thay đổi được nữa.` and Leo is still a participant

## MODIFIED Requirements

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
- **WHEN** Leo taps `Rời challenge` and `Xác nhận rời`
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

