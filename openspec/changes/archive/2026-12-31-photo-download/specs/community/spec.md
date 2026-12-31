## ADDED Requirements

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
