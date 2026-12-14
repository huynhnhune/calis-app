## Wave plan

Three devs, two QEs. FBs in the same wave share no file. A wave starts only after the FBs it depends on are merged by the TL.

| Wave | FBs | Why |
|---|---|---|
| 1 | FB-1 (dev-1, qe-2) · FB-4 (dev-2, qe-2) | FB-1 owns the editor screen (`AssignScreen.tsx`, `MembersPanel.tsx`, `assign.test.tsx`, `app.css`). FB-4 (prototype) has no dependency and touches only `prototype/index.html` and `demo/index.html`. FB-4's visual parity step runs after FB-1 is merged (see its card). |
| 2 | FB-2 (dev-3, qe-1) · FB-3 (dev-1, qe-2) | Both need FB-1 merged: FB-2 deletes `canMoveRow`/`moveRow`, which `AssignScreen.tsx` imports until FB-1; FB-3's journeys exercise the new screen. They share no file (`packages/domain/` vs `apps/web/e2e/`). |

Follows the SA's FB-1..FB-4 and waves unchanged. FB-1 is far larger than 150 lines (about 30 test rewrites plus the screen); it cannot be split because one FB must own `AssignScreen.tsx` and `assign.test.tsx` end to end, and two FBs in one wave cannot share a file.

Group numbers: the four FBs are groups 1 to 4, so the close group is 5.

## 1. FB-1 · dev-1 · [ui] Editor screen
- [x] 1.1 Tests written and seen failing
- [x] 1.2 Implementation green
- [x] 1.3 QE passed (qe-2)
- [x] 1.4 Merged by TL

## 2. FB-2 · dev-3 · [ui] Domain cleanup (delete the move helpers)
- [x] 2.1 Tests written and seen failing
- [x] 2.2 Implementation green
- [x] 2.3 QE passed (qe-1)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-1 · [e2e] Journeys and layout for the editor screen
- [x] 3.1 Tests written and seen failing
- [x] 3.2 Implementation green
- [x] 3.3 QE passed (qe-2)
- [x] 3.4 Merged by TL

## 4. FB-4 · dev-2 · [proto] Prototype follows the editor screen
- [ ] 4.1 Prototype edited and rebuilt (demo, Chakra)
- [ ] 4.2 Implementation green (parity run recorded)
- [ ] 4.3 QE passed (qe-2)
- [ ] 4.4 Merged by TL

## 5. Close
- [ ] 5.1 Integration test passed (qe-1 functional, qe-2 experience)
- [ ] 5.2 Overview, log and UI spec updated
- [ ] 5.3 Report written and change archived
