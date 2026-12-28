# Spec Delta

## MODIFIED Requirements

### Requirement: Automatic feed events
The system SHALL post feed events for personal records, skill unlocks, streak milestones (7, 14, 21, 30, 50, 100 days), challenge rank gains, group photos and session cancellations. The Bảng tin tab SHALL NOT show park session check-ins, including those recorded before this rule, and they SHALL NOT count toward the number of events it loads. If the feed cannot be loaded, the Bảng tin tab SHALL say so instead of staying blank.

#### Scenario: Personal record
- **WHEN** Đông records 15 dips after a previous best of 13
- **THEN** the feed shows that Đông set a new Max Dips record of 15

#### Scenario: Check-ins stay off the feed
- **GIVEN** members checked in to last week's park session and Như reached a 28-day streak
- **WHEN** Leo opens the Bảng tin tab
- **THEN** Như's streak is shown and no check-in is shown

#### Scenario: Check-ins do not use up the feed
- **GIVEN** the newest events include check-ins
- **WHEN** the feed loads its 50 newest events
- **THEN** check-ins are left out before the 50 are counted

#### Scenario: A feed that fails to load says so
- **WHEN** loading the feed fails
- **THEN** the Bảng tin tab shows "Không tải được bảng tin." with the reason
