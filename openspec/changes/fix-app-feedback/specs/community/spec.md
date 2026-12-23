# Spec Delta

## MODIFIED Requirements

### Requirement: Automatic feed events
The system SHALL post feed events for personal records, skill unlocks, streak milestones (7, 14, 21, 30, 50, 100 days), challenge rank gains, check-ins and session cancellations. If the feed cannot be loaded, the Bảng tin tab SHALL say so instead of staying blank.

#### Scenario: Personal record
- **WHEN** Đông records 15 dips after a previous best of 13
- **THEN** the feed shows that Đông set a new Max Dips record of 15

#### Scenario: A feed that fails to load says so
- **WHEN** loading the feed fails
- **THEN** the Bảng tin tab shows "Không tải được bảng tin." with the reason
