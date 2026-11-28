## ADDED Requirements

### Requirement: Photo storage
Photos SHALL be stored as private files under the owner's folder `<group>/<owner>/`, resized on the device so the longest side is at most 1600px, and shown through links that expire. The system SHALL reject a photo record whose path is outside the owner's folder.

#### Scenario: Path outside the owner's folder
- **WHEN** Leo records a photo whose path is in Vy's folder
- **THEN** the request is rejected

#### Scenario: Large photo is resized
- **GIVEN** a 4032×3024 photo
- **WHEN** it is prepared for upload
- **THEN** it becomes 1600×1200

## MODIFIED Requirements

### Requirement: Album and sharing
Members SHALL post photos with an optional caption and session; the album SHALL list group photos newest first, excluding challenge photos.

#### Scenario: Challenge photos are excluded
- **WHEN** a member opens the album
- **THEN** no commitment-challenge photo appears

#### Scenario: Post to the album
- **WHEN** Leo picks a photo and writes the caption "Sáng nay" in the album
- **THEN** the photo is uploaded as an album photo with that caption
