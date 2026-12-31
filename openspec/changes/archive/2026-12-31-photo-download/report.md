# Report: photo-download
Date: 2026-12-31 · Branch: change/add-exercises (contains this change; cut from main 98964e6) · Result: ✅ in production (migration `20261128003000` on calis-dev and calis-prod since 2026-12-31 09:00, merged into `main` and pushed the same morning); iPhone build 0.5.2 (4) uploaded to App Store Connect 08:53; checks on real phones still open
Models: Team Lead Opus 5.6 · PO Opus 5.5 medium · SA none (small-change lane) · TL Sonnet 5.5 medium · devs Haiku 5.5 low · QEs Haiku 5.5 low · overrides: none known (the status file has no `[auto]` lines for this run, so the agents' models are from their definitions)

## What users see change
- The enlarged view of an album or session photo (Album tab `Xem ảnh của …`, Bảng tin `Xem ảnh lớn`) has a `Tải về` button for every member, not only the poster, and the note `Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.`
- On a phone the system share sheet opens (`Lưu hình ảnh` saves to Ảnh); on a computer a file `calis-lvt-<8 characters>.jpg` is downloaded. The view stays open.
- While saving the button reads `Đang tải…`; a deleted photo shows `Ảnh này đã bị xóa.`, no network shows `Chưa tải được ảnh. Kiểm tra mạng rồi thử lại.`; closing the share sheet is no error.
- The group cover view and challenge photos have no `Tải về`. The iOS app has the button in its next build (4).

## BR (PO): scenarios
13 scenarios, each with a test of the exact name (11 in `apps/web/src/features/community/photo-download.test.tsx`, 2 in `apps/web/src/shared/savePhoto.test.ts`; `Challenge photos offer no download` and `Group cover view has no download` already held). All passed.
Spec review (SA): none (no SA in this lane). The stakeholder approved the BR on 2026-12-31 with the recommended Q1 (show the note), Q2 (no button on the cover), Q3 (iOS app gets it).

## EA (TL, `design.md`): key decisions
- `api.downloadPhoto` fetches the stored file at the tap through `storage.download` with a `cacheNonce`, never the cached signed link. Not found is only status 404 or statusCode '404' (HTTP 400 also answers an expired session, so it is an ordinary failure; corrected before dispatch). RLS answers "not found" too, so deleted and not-readable read the same.
- Share sheet only on a touch device with file sharing; a computer always gets a downloaded file. `AbortError` is no error; any other share failure (for example an expired tap on a slow network) falls back to the link.
- Button in the dialog body, `ConfirmDialog` untouched; hidden in the delete-confirm state; explicit `album`/`session` test.
- No new plugin and no database change; `NSPhotoLibraryAddUsageDescription` = `Lưu ảnh của nhóm vào thư viện Ảnh.`

## FB (TL): work split
| FB | Dev | QE | Fix rounds | Merge | Model (dev · QE) |
|---|---|---|---|---|---|
| FB-1 API and helper | dev-1 | qe-1 | 0 | 42adcc6 | Haiku 5.5 low · Haiku 5.5 low |
| FB-3 prototype | dev-2 | qe-2 | 0 | 01709f6 | same |
| FB-2 dialog and Info.plist | dev-3 | qe-2 | 1 spacing fix after QE (946b345, 12 px at 320 px) | 96a668e | same |

## Testing (QE)
- FB-1: 11/11 tests, type check green. FB-2: 23/23 tests; the red commit had 9 failed and the 2 "already holds" green. FB-3 in Chromium at 320 and 360 px, light and dark.
- Full suite on 946b345 (2026-12-31 08:31–08:34): knowledge 45 files 0 problems, OpenSpec 16/16, type check green, web 404/404 in 41 files, domain 22/22, database 288/288 in 23 files, Playwright 69/69 with 3 workers including the visual comparison (challenges 10.6% light, calendar-details 12.9% and 12.0%, the known band).
- Final suite on the commit that holds both changes: `npm run check` exit 0 (knowledge 45 files 0 problems, OpenSpec 15/15, type check green, web 404/404 in 41 files, domain 22/22, database 289/289 in 23 files), Playwright 69/69 with 3 workers in 2.0 min, visual comparison included; 2026-12-31 08:56 to 08:59 on 51bc18c.
- Browser at 320, 360 and 768 px, light and dark: button 48 px high on its own row, note once, hidden in the confirm state, the cover has neither; a real 1600x1067 JPEG saved from a 2400x1600 upload. iPhone 17 simulator (iOS 27.2, trial data): `Tải về` opened the share sheet with `calis-lvt-6211e02c` (JPEG, 512 KB), `Lưu hình ảnh` asked permission with our text and saved a 1600x1068 JPEG to Photos; the dialog stayed open. So no plugin is needed.

## Review and merge (TL)
- Defects caught: the card's fixture made Leo the owner of Vy's photo (`ownerId: 'vy'` added); HTTP 400 mapped to "deleted" (narrowed to 404 before dispatch, with `downloadPhoto.test.ts`); no space between the note and `Tải về` (946b345).
- Escaped defects: none from this change. Found by the breaker, older than this change: see open items.

## Open items and risks
- Double tap on `Đăng ảnh` (Nhóm → Album) posts two photos, 2 of 2 fresh contexts. Triage: a defect in `PhotoPost` (`GroupScreen.tsx`), the same on main 98964e6, also with the real API (the button's `disabled={post.isPending}` lags one render). Not fixed here; for a separate change, with a double-click test that fails before the fix, and a look at the other buttons that call `mutate` on click.
- Manual by design: M1 a real iPhone (Safari and installed web app), M2 the iOS app on a real device after build 4, M3 a real Android phone, M4 Safari on a computer. The error states were not measured in a browser. Not yet accepted by the stakeholder.
- On a very slow network the share sheet may be refused after the fetch; the link fallback then saves a file.

## Decisions for you
- Merge change/add-exercises (both changes) into main, push (web deploy), and send iPhone build 4 to TestFlight: approved and done on 2026-12-31. The stakeholder still adds build 4 to a TestFlight group.
