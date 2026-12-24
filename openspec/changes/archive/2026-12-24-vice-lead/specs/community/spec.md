## ADDED Requirements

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
