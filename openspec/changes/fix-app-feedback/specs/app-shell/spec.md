# Spec Delta

## MODIFIED Requirements

### Requirement: Mobile layout
On screens from 360px wide every tab SHALL fit the width without sideways scrolling, every control SHALL be at least 44px tall, and no text SHALL be smaller than 11px. Text fields SHALL use at least 16px text so iOS does not zoom the page. The brand bar SHALL appear only in trial mode, and the status bar area SHALL stay covered so content does not show through it.

#### Scenario: Narrow phone
- **GIVEN** a 360px wide screen
- **WHEN** each tab is opened
- **THEN** nothing scrolls sideways, every control is at least 44px tall and no text is under 11px

#### Scenario: No brand bar for members
- **WHEN** a member opens the app outside trial mode
- **THEN** no "Calis Lê Văn Tám" bar is shown above the screen
