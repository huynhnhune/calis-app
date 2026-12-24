# FB-4 · Vice lead on sessions, group cover and challenges
Dev: dev-1 · QE: qe-2 · Wave: 2 · Lane: [ui] · Tasks: 4.1–4.4 · Depends on: FB-1, FB-2

## Goal
Sessions, the group cover, the cover photo view and challenges follow `leads(role)`, and the challenge privacy texts name the vice lead.

## Scenarios (test names, exact)
- Refused leader function shows the leader or vice lead message (specs/app-shell/spec.md) · new · `sessions.test.tsx`
- Vice lead sees the session controls (specs/app-shell/spec.md) · new · `sessions.test.tsx`
- Vice lead sees challenge creation and the cover control (specs/app-shell/spec.md) · new · `group.test.tsx`
- Vice lead sees the cover removal in the photo view (specs/app-shell/spec.md) · new · `photos.test.tsx`
- A member still sees no leader controls (specs/app-shell/spec.md) · new · `group.test.tsx` (and `photos.test.tsx` for the photo view)
- Join section names who sees the photos (specs/challenges/spec.md) · new · `group.test.tsx`
- Vice lead who has not joined sees no grid (specs/challenges/spec.md) · new · `checkin-grid.test.tsx`

## Contract (design.md › UI per touched screen; `leads` from `apps/web/src/shared/roles.ts`, merged by FB-2)
- `SessionsScreen.tsx`: `const leader = leads(me.data?.role)`.
- `GroupScreen.tsx`: the `PhotoPicker` condition uses `leads(me.data?.role)`.
- `PhotoParts.tsx`: `canDelete` for `cover` uses `leads(me.data.role)` (`Gỡ ảnh bìa` → `Xác nhận xóa`).
- `Challenges.tsx`: `const leader = leads(me.data?.role)` (create); `participantPhotos` `enabled: commit && leads(me.data?.role)`; join text → `Nộp ảnh trước khi bắt đầu. Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.`; before-photo label → `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem`.
- Expected texts: `+ Tạo challenge`, `Đổi ảnh`, `Gỡ ảnh bìa`, `+ Thêm buổi`, `Hủy buổi`, `Khôi phục` visible for `dong`, absent for `leo`.
- Refused function: `cancelSession` rejects `new Error('only the leader can do this')` → alert `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`
- Vice lead not joined: `fakeApi(dong)` with the challenge `joined: false` → no list `Ngày check-in`.

## Files
Edit:
- `apps/web/src/features/park-sessions/SessionsScreen.tsx`
- `apps/web/src/features/community/GroupScreen.tsx`
- `apps/web/src/features/community/Challenges.tsx`
- `apps/web/src/shared/PhotoParts.tsx`
- `apps/web/src/features/park-sessions/sessions.test.tsx`
- `apps/web/src/features/community/group.test.tsx`
- `apps/web/src/features/community/photos.test.tsx`
- `apps/web/src/features/community/checkin-grid.test.tsx`
Touch nothing else.

## Pattern to follow
`features/park-sessions/sessions.test.tsx` and `features/community/photos.test.tsx`: copy their mocks, render helper and leader-control tests, then swap the viewer.

## Test setup
- Mocks as each file has today: `vi.mock('../../shared/api', () => ({ get api() { return h.api; } }))` (copy whatever extra exports the file's mock already lists).
- Use `fakeApi(dong)` from `apps/web/src/test/fakeApi.ts` (`dong` was added by FB-2); `fakeApi(leo)` for the member.
- Keep each file's `// spec:` header and add the requirement names it now covers.

## Steps
1. Write the tests named as the scenarios; run them and see them fail. Commit: `test(FB-4): vice lead sessions, cover and challenges`
2. Implement until green; run the type check. Commit: `feat(FB-4): vice lead sessions, cover and challenges`

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm test -w @calis/web -- src/features/park-sessions src/features/community` · Type check: `export PATH=/usr/local/bin:$PATH && npm run typecheck`

## Reach (for screen acceptance lines)
- Tập chung: tab Tập chung.
- Group cover and challenges: tab Nhóm → cover `Đổi ảnh`, `+ Tạo challenge`, a challenge's join section.
- Cover photo view: Nhóm → tap the cover → `Gỡ ảnh bìa` → `Xác nhận xóa`.

## Acceptance (QE checks each line)
- [ ] Every scenario name above appears as a test title in the named file and passes (`grep` each).
- [ ] `grep -rn "role === 'leader'" apps/web/src/features/park-sessions apps/web/src/features/community apps/web/src/shared/PhotoParts.tsx` returns nothing for permission checks.
- [ ] The two Challenges texts read exactly `Nộp ảnh trước khi bắt đầu. Ảnh chỉ bạn, trưởng nhóm và vice lead xem được.` and `Ảnh trước · chỉ bạn, trưởng nhóm và vice lead xem`.
- [ ] `leo` sees none of `+ Tạo challenge`, `Đổi ảnh`, `Gỡ ảnh bìa`, `+ Thêm buổi`, `Hủy buổi` in the tests.
- [ ] In trial mode (`npm start`, :5173) as Phi Le, the new texts show; no layout change at 360px (text may wrap, no overflow), light and dark.
- [ ] No other file changed (`git diff --stat`).

## Rules that apply
- Business rules live in the database; the client only shows or hides.
- Every test carries its scenario's exact name; `test(` commit before `feat(`.
- `docs/ui-spec.md` wording and tap-target rules.
