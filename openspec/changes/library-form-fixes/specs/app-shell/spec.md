## ADDED Requirements

### Requirement: Form text does not make the phone zoom
Text inputs, selects and text areas SHALL use text of at least 16px, except the member picker of trial mode.

#### Scenario: Inputs on a phone
- **WHEN** a screen with a form is opened on a phone
- **THEN** no input, select or text area has text under 16px

### Requirement: An error stays on its screen
When a screen fails to render, the app SHALL show a message with a way to reload in its place and SHALL keep the navigation.

#### Scenario: One screen fails
- **WHEN** the Lịch screen throws while rendering
- **THEN** a message with a reload button shows, the navigation stays, and another tab opens normally
