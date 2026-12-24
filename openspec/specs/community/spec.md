# community Specification

## Purpose

Lets the group cheer each other on: an automatic feed of milestones, reactions, comments, pokes and a shared album.

## Requirements

### Requirement: Automatic feed events
The system SHALL post feed events for personal records, skill unlocks, streak milestones (7, 14, 21, 30, 50, 100 days), challenge rank gains, check-ins and session cancellations.

#### Scenario: Personal record
- **WHEN** Đông records 15 dips after a previous best of 13
- **THEN** the feed shows that Đông set a new Max Dips record of 15

### Requirement: Reactions and comments
Members SHALL toggle one of four reactions per event and add comments; each member SHALL have at most one of each reaction on an event.

#### Scenario: Toggle a reaction
- **WHEN** Leo reacts with fire twice on the same event
- **THEN** Leo's fire reaction is removed after the second time

### Requirement: Pokes
A member SHALL poke another member who has not confirmed today, at most once per person per day.

#### Scenario: Poke limit
- **WHEN** Leo pokes Becky twice today
- **THEN** only one poke is recorded

### Requirement: Album and sharing
Members SHALL post photos with an optional caption and session; the album SHALL list group photos newest first, excluding challenge photos.

#### Scenario: Challenge photos are excluded
- **WHEN** a member opens the album
- **THEN** no commitment-challenge photo appears

#### Scenario: Post to the album
- **WHEN** Leo picks a photo and writes the caption "Sáng nay" in the album
- **THEN** the photo is uploaded as an album photo with that caption

### Requirement: Photo storage
Photos SHALL be stored as private files under the owner's folder `<group>/<owner>/`, resized on the device so the longest side is at most 1600px, and shown through links that expire. The system SHALL reject a photo record whose path is outside the owner's folder.

#### Scenario: Path outside the owner's folder
- **WHEN** Leo records a photo whose path is in Vy's folder
- **THEN** the request is rejected

#### Scenario: Large photo is resized
- **GIVEN** a 4032×3024 photo
- **WHEN** it is prepared for upload
- **THEN** it becomes 1600×1200

### Requirement: Group cover is managed by the leader and the vice lead
The leader and the vice lead SHALL be able to set the group cover photo on Nhóm (`Thêm ảnh`, or `Đổi ảnh` when one exists; `add_photo` with kind cover) and to remove it with `Gỡ ảnh bìa` in the cover photo view (`group_photo_delete_target`). A member SHALL NOT set or remove the cover.

#### Scenario: Vice lead sets the group cover
- **GIVEN** Đông is the vice lead and the group has no cover
- **WHEN** Đông taps `Thêm ảnh` on Nhóm and picks a photo
- **THEN** it is the group cover

#### Scenario: Vice lead removes the group cover
- **GIVEN** Đông is the vice lead and the group has a cover set by Phi Le
- **WHEN** Đông opens the cover photo view, taps `Gỡ ảnh bìa` and confirms with `Xác nhận xóa`
- **THEN** the cover photo is deleted

#### Scenario: A member cannot set the cover
- **WHEN** Leo, a member, adds a photo as the group cover
- **THEN** the request is rejected

#### Scenario: A member cannot remove the cover
- **WHEN** Leo, a member, asks to delete the group cover
- **THEN** the request is rejected and the cover stays
