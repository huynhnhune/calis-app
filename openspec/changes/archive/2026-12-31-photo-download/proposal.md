## Why

The stakeholder (2026-12-30): "Tạo thêm nút tải về cho ảnh được up lên album của nhóm" (add a download button for photos uploaded to the group's album). Today a group photo can only be looked at: the enlarged view `Ảnh phóng to` has `Đóng` and, for the owner, `Xóa ảnh`, and there is no download or share code anywhere in `apps/web/src`. Photos are private files behind one-hour signed links ([/decisions/photo-storage.md](../../../knowledge/decisions/photo-storage.md)), so a member cannot simply keep the link either.

## What Changes

- The enlarged view of a group photo gets a `Tải về` button (the stakeholder's word). It opens from the Album tab (`Xem ảnh của …`) and from a photo on Bảng tin (`Xem ảnh lớn`); both list what `api.album()` returns, kinds `album` and `session`.
- Every member of the group may download any album or session photo, not only their own. This is what storage already allows: the policy "group media: members read" lets every member of the group read `group-media` (`20261128000900_supabase_only_storage_cron.sql:9-10`). No database change.
- The file is the stored JPEG, longest side at most 1600 px; the camera original was never uploaded. On a computer it is saved as a `.jpg` file; on a phone the phone's own save or share options open.
- `Tải về` is a normal button, never in the danger colour, and never asks to delete or deletes.
- Unhappy paths: no network, the photo deleted meanwhile, a link older than one hour, a double tap, and closing the phone's share options.
- Challenge before and after photos and the group cover get no `Tải về` (they open no enlarged view or are not album photos; see Out of scope and Q2).

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `community`: four new requirements, "Download a group photo", "Download stays apart from delete", "A failed download keeps the enlarged view usable" and "No download for challenge photos or the group cover". "Album and sharing" and "Photo storage" are unchanged.

## Impact

- Web: `apps/web/src/shared/PhotoParts.tsx` `PhotoDialog`, which is shared by the Album tab, Bảng tin and the group cover view (`GroupScreen.tsx:84, 135, 225`), so the cover view must be kept without the button. The API layer (`shared/api/types.ts`, `supabaseApi.ts`, the trial-mode `local/localApi.ts`) may need a way to fetch the file; the SA decides in `design.md`.
- iOS app: saving to the photo library needs a permission text the shell's `Info.plist` does not have yet (it has `NSCameraUsageDescription` and `NSPhotoLibraryUsageDescription` only) and a new build; see Q3. Build 0.5.2 (2) is waiting for Beta App Review and build 3 is uploaded without this button, so the button reaches the iPhone app in the next build after those, with the permission text.
- Prototype: the same button in `prototype/index.html`'s photo view (line 2010), then demo, Chakra build and visual parity, per `CLAUDE.md`. No seed data changes, so no `ver` bump.
- Database, migrations, RLS and storage policies: none.
- Manual checks (cannot be automated here): saving on an iPhone (installed web app and iOS app) and on an Android phone; closing the phone's share options.

## Out of scope

- Downloading several photos at once ("download all", a selection, a zip).
- The group cover and avatars (pending Q2 for the cover).
- Commitment-challenge before and after photos: they are private to the owner, the leader and vice leads ([/decisions/privacy.md](../../../knowledge/decisions/privacy.md)) and are not album photos.
- Session photos on a Tập chung session card: they are not tappable today; the same photos are downloadable from the Album tab.
- The camera original or any size other than the stored 1600 px JPEG.
- Sharing a link to the photo outside the app (links expire after one hour by design).
- Counting or notifying downloads; any change to who may see or delete a photo.
- The album's 60-photo limit (`api.album()` `limit(60)`).

## Open questions

All answered. The stakeholder approved the BR with the three recommended options on 2026-12-31: "duyệt nút \"Tải về\"". Each answer stands next to its question.

- **Q1.** Should the enlarged view say that the download is the resized photo? Options: (a) one small muted line `Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.` under the photo; (b) say nothing. Recommend (a): the Team Lead noted that a member expecting the camera original should be told, and nothing larger exists to download. **Answer (2026-12-31): (a).**
- **Q2.** Should the group cover view get `Tải về` too? Options: (a) no, only album and session photos, as the stakeholder named the album; (b) yes. Recommend (a). **Answer (2026-12-31): (a).**
- **Q3.** Should the iOS app get the button in this change? It needs a permission text for adding to Photos (proposed `Lưu ảnh của nhóm vào thư viện Ảnh.`) and a new iOS build. Options: (a) yes, in the next iPhone build, with the permission text; (b) web and Android only, and the iOS app shows no `Tải về` for now. Recommend (a): the iOS app runs the same web code. **Answer (2026-12-31): (a).** Build 0.5.2 (2) is waiting for Beta App Review and build 3 is uploaded without the button, so it comes in the build after those.
