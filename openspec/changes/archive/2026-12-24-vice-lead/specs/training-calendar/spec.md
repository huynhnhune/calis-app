## RENAMED Requirements

- FROM: `### Requirement: Leader override`
- TO: `### Requirement: Leader and vice lead override`

## MODIFIED Requirements

### Requirement: Default training days per level
The leader and the vice lead SHALL set default training weekdays for each level. A member without their own plan SHALL follow their level's default.

#### Scenario: Member follows the level default
- **GIVEN** level base trains Monday, Wednesday and Friday
- **WHEN** a base member without their own plan looks at a Thursday
- **THEN** Thursday is a planned rest day for them

#### Scenario: Vice lead sets a level's default days
- **GIVEN** Đông is the vice lead
- **WHEN** Đông sets level base's default days to Tuesday and Thursday
- **THEN** members of level base without their own plan follow Tuesday and Thursday

#### Scenario: Member cannot set a level's default days
- **WHEN** Leo, a member, tries to set level base's default days
- **THEN** the request is rejected

### Requirement: Leader and vice lead override
The leader and the vice lead SHALL be able to set any member's training days effective immediately, and to return the member to the level default. The vice lead SHALL NOT change the leader's days (Q10); the leader still can. Both SHALL see every member's schedule in `Từng thành viên`; a vice lead's own chosen days SHALL be marked `Tự chọn`, as a member's are (Q7).

#### Scenario: Override for an injured member
- **WHEN** the leader sets Đông's days to Monday, Thursday and Saturday
- **THEN** Đông's plan changes from today

#### Scenario: Vice lead overrides a member's days
- **GIVEN** Đông is the vice lead
- **WHEN** Đông sets Leo's days to Monday, Thursday and Saturday
- **THEN** Leo's plan changes from today

#### Scenario: Vice lead cannot change the leader's days
- **GIVEN** Đông is the vice lead and Phi Le trains Tuesday and Thursday
- **WHEN** Đông sets Phi Le's days to Tuesday and Saturday, or returns Phi Le to the level default
- **THEN** the request is rejected with `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` and Phi Le still trains Tuesday and Thursday

#### Scenario: Leader still overrides his own days
- **GIVEN** Đông is the vice lead
- **WHEN** Phi Le sets his own days to Tuesday and Saturday from `Từng thành viên`
- **THEN** Phi Le's plan changes from today

#### Scenario: Vice lead sees every member's schedule
- **GIVEN** Đông is the vice lead
- **WHEN** Đông opens `Từng thành viên` in Giao bài
- **THEN** Đông sees every member of the group with their level and training days

#### Scenario: Vice lead's own days show as self-chosen
- **GIVEN** Đông is the vice lead and chose his own days in the Tôi tab
- **WHEN** Phi Le opens `Từng thành viên`
- **THEN** Đông's row is sorted by join date among the members and reads `Tự chọn`
