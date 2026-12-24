# FB-6 · End-to-end journey: the trial picker marks the vice lead
Dev: dev-3 · QE: qe-2 · Wave: 2 · Lane: [e2e] · Tasks: 6.1–6.4 · Depends on: FB-1, FB-2, FB-5

## Goal
One Playwright journey proves a leader appoints a vice lead in trial mode and the picker and tabs follow.

## Scenarios (test names, exact)
- Trial picker marks the vice lead (specs/membership/spec.md) · new · `apps/web/e2e/journeys.spec.ts`

## Contract (design.md › Part E)
1. Select `Phi Le (trưởng nhóm)` in the picker.
2. Go to `#assign`, press `Thành viên`, then the button `Xem hồ sơ Đông`.
3. Press `Đặt làm vice lead`; expect the button `Thôi vice lead`.
4. Select `Đông (vice lead)`.
5. Expect the nav tab `Giao bài`, and on `#me` the text `Vice lead · Nhóm Trung cấp`.

## Files
Edit: `apps/web/e2e/journeys.spec.ts` (add one test). Touch nothing else.

## Pattern to follow
The leader journey at the top of `apps/web/e2e/journeys.spec.ts`: how it opens the page, picks a person in the picker and goes to a hash.

## Test setup
Trial mode starts its own servers (Playwright config). Add the `// spec:` line for membership (Vice lead label) to the file's header if it lacks one.

## Steps
1. Write the test named as the scenario; run it and see it fail (the picker has no `(vice lead)` option until FB-2 and FB-5 are merged; branch from `change/vice-lead` after they are). Commit: `test(FB-6): trial picker marks the vice lead`
2. If it passes on the merged base, there is no `feat` step: commit nothing more and say so in the handoff. If it fails for a selector reason, fix the test only and commit as `test(FB-6): <fix>`; a product bug goes back to the TL.

## Commands
Test: `export PATH=/usr/local/bin:$PATH && npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts -g "Trial picker marks the vice lead"` · Type check: `npm run typecheck`
Parallel Playwright runs time out when the Mac is busy; `--workers=1`.

## Reach
App start → picker `Phi Le (trưởng nhóm)` → Giao bài → Thành viên → `Xem hồ sơ Đông` → `Đặt làm vice lead` → picker `Đông (vice lead)` → tab Tôi.

## Acceptance (QE checks each line)
- [ ] The test title is exactly `Trial picker marks the vice lead` (`grep`).
- [ ] The test passes alone with `--workers=1` and the other tests in the file still pass (`npm run e2e -w @calis/web -- --workers=1 journeys.spec.ts`).
- [ ] The test uses the five steps above, with accessible names (roles and text), no CSS class selectors.
- [ ] Only `journeys.spec.ts` changed.

## Rules that apply
- Every test carries its scenario's exact name; the test commit comes before any feat commit.
- `--workers=1` on this Mac.
