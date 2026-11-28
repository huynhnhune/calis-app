## MODIFIED Requirements

### Requirement: Check-in and photos
On the session's day a member SHALL be able to check in. Only members who checked in SHALL be able to add photos to that session.

#### Scenario: Photo without check-in
- **WHEN** a member who did not check in tries to add a photo to a past session
- **THEN** the request is rejected

#### Scenario: Photo after check-in
- **GIVEN** Leo checked in to today's session
- **WHEN** Leo adds a photo from the session card
- **THEN** the photo is uploaded as a photo of that session
