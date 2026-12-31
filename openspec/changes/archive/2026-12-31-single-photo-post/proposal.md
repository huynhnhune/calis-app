## Why

The breaker (qe-3) found on 2026-12-31 that double-tapping `Đăng ảnh` in Nhóm → Album posts two identical photos (2 of 2 fresh contexts; one tap gives one). The stakeholder: "sửa luôn lỗi bấm đúp đăng ảnh hai lần đi". The defect is older than the `photo-download` change (the same code on main 98964e6). Cause: `PhotoPost` in `apps/web/src/features/community/GroupScreen.tsx` disables the button with `post.isPending`, which reaches the screen one render after the first tap, so a second tap in that gap starts a second upload with a new random path and a second `photos` row. The real API does the same.

## What Changes

- One tap on `Đăng ảnh` posts one photo, however fast it is tapped twice, from the Album tab and from Bảng tin (both use `PhotoPost`).
- After a failed upload the person can tap `Đăng ảnh` again and it posts.
- No wording, layout or database change.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `community`: new requirement "One tap posts one photo".

## Impact

- Web: `PhotoPost` in `apps/web/src/features/community/GroupScreen.tsx` only. Database, API and prototype unchanged (the prototype posts synchronously and clears its pending photo in the same step, so a second tap does nothing).

## Out of scope

- Other buttons that start a request on tap: they are listed for the stakeholder to decide, not changed here.
- The group cover picker, challenge photo pickers and the `Tải về` button (the last already guards against a double tap).

## Open questions

- none
