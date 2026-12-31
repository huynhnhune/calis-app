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

### Requirement: Download a group photo
The enlarged view `Ảnh phóng to` of an album or session photo, opened from the Album tab or from Bảng tin, SHALL show a `Tải về` button to every member of the group, whoever posted the photo. `Tải về` SHALL save the stored photo as a JPEG file (`.jpg`, longest side at most 1600 px): on a computer as a downloaded file, on a phone through the phone's own save or share options. The view SHALL say once that the file is the resized photo.

#### Scenario: Member downloads another member's album photo
- **GIVEN** Vy posted an album photo with the caption "Sáng nay"
- **WHEN** Leo opens it from the Album tab and taps `Tải về` on a computer
- **THEN** a `.jpg` file of that photo is downloaded, its longest side at most 1600 px, the enlarged view stays open and shows no `Xóa ảnh`

#### Scenario: Member downloads a session photo from Bảng tin
- **GIVEN** Becky posted a photo tied to a park session
- **WHEN** Leo opens it with `Xem ảnh lớn` on Bảng tin and taps `Tải về`
- **THEN** a `.jpg` file of that photo is downloaded

#### Scenario: Enlarged view says the download is resized
- **WHEN** Leo opens an album photo in the enlarged view
- **THEN** the view shows `Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.` once, in small muted text

#### Scenario: Download after the photo link expired
- **GIVEN** Leo opened Vy's album photo in the enlarged view more than one hour ago
- **WHEN** Leo taps `Tải về`
- **THEN** the photo is still downloaded

#### Scenario: Download on an iPhone
- **WHEN** Leo taps `Tải về` on an iPhone, in the installed web app or the iOS app
- **THEN** the iPhone's own options open and Leo can save the photo to Ảnh

### Requirement: Download stays apart from delete
`Tải về` SHALL be a normal button, never in the danger colour, and SHALL NOT delete a photo or ask to delete one. The owner SHALL see `Tải về` and `Xóa ảnh` as two separate buttons.

#### Scenario: Owner sees download and delete as separate buttons
- **GIVEN** Leo posted an album photo
- **WHEN** Leo opens it in the enlarged view
- **THEN** `Tải về` and `Xóa ảnh` are two separate buttons and `Tải về` is not in the danger colour

#### Scenario: Downloading never deletes
- **GIVEN** Leo posted an album photo
- **WHEN** Leo taps `Tải về` in its enlarged view
- **THEN** no delete confirmation appears and the photo stays in the album

### Requirement: A failed download keeps the enlarged view usable
While a download is being prepared, `Tải về` SHALL read `Đang tải…` and SHALL NOT be tappable. A failed download SHALL save nothing and SHALL show its reason in the enlarged view (`err`, role alert): `Ảnh này đã bị xóa.` when the photo no longer exists, otherwise `Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.`; `Tải về` and `Đóng` SHALL keep working. Closing the phone's save or share options SHALL NOT be an error.

#### Scenario: Download without network shows a message
- **GIVEN** Leo has Vy's album photo open in the enlarged view and his device goes offline
- **WHEN** Leo taps `Tải về`
- **THEN** nothing is saved, `Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.` is shown in the view, and `Tải về` and `Đóng` still work

#### Scenario: Download of a photo deleted meanwhile
- **GIVEN** Leo has Vy's album photo open in the enlarged view
- **AND** Vy deletes that photo
- **WHEN** Leo taps `Tải về`
- **THEN** nothing is saved, `Ảnh này đã bị xóa.` is shown in the view, and `Đóng` closes it

#### Scenario: Download cannot be started twice at once
- **WHEN** Leo taps `Tải về` and taps it again before the first download is ready
- **THEN** the button reads `Đang tải…` and cannot be tapped, and only one file is saved

#### Scenario: Closing the share options is not an error
- **GIVEN** Leo tapped `Tải về` on a phone and the phone's save or share options opened
- **WHEN** Leo closes them without saving
- **THEN** no error message is shown and the enlarged view stays open with `Tải về` tappable

### Requirement: No download for challenge photos or the group cover
Commitment-challenge before and after photos SHALL NOT offer `Tải về` anywhere, and the group cover view SHALL NOT show `Tải về`.

#### Scenario: Challenge photos offer no download
- **GIVEN** Leo joined a commitment challenge with a before photo
- **WHEN** Phi Le opens that challenge and sees Leo's before photo
- **THEN** no `Tải về` is offered for it

#### Scenario: Group cover view has no download
- **GIVEN** the group has a cover photo
- **WHEN** Leo opens the cover photo view
- **THEN** the view shows no `Tải về`

### Requirement: One tap posts one photo
Tapping `Đăng ảnh` SHALL post one photo, however quickly it is tapped more than once, whether the form was opened from the Album tab or from Bảng tin. After a failed post the person SHALL be able to tap `Đăng ảnh` again and it posts.

#### Scenario: Double tap on Đăng ảnh in the Album posts one photo
- **GIVEN** Leo picked a photo in the Album tab and the form `Đăng ảnh` is open
- **WHEN** Leo taps `Đăng ảnh` twice in quick succession
- **THEN** one photo is posted, not two

#### Scenario: Double tap on Đăng ảnh from Bảng tin posts one photo
- **GIVEN** Leo picked a photo with `+ Đăng ảnh` on Bảng tin and the form is open
- **WHEN** Leo taps `Đăng ảnh` twice in quick succession
- **THEN** one photo is posted, not two

#### Scenario: A failed post can be tapped again
- **GIVEN** Leo tapped `Đăng ảnh` and the upload failed
- **WHEN** Leo taps `Đăng ảnh` again
- **THEN** the photo is posted
