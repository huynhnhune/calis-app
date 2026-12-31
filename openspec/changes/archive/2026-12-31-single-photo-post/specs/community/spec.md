## ADDED Requirements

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
