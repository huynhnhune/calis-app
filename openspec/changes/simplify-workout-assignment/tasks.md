## Wave plan

Three devs, two QEs. FBs in the same wave share no file. A wave starts only after the FBs it depends on are merged by the TL.

| Wave | FBs | Why |
|---|---|---|
| 1 | FB-1 (dev-1, qe-1) · FB-4 (dev-2, qe-2) | FB-1 is the pure helpers FB-2 imports. FB-4 (prototype) has no dependency and touches disjoint files. |
| 2 | FB-2 (dev-3, qe-2) | The editor imports FB-1 (`@calis/domain` `rows.ts`), so FB-1 must be merged first. It owns `AssignScreen.tsx`, `assign.test.tsx` and `app.css` alone. |
| 3 | FB-3 (dev-1, qe-2) | The e2e journeys run against the real editor, so FB-2 must be merged first. |

| 4 (fix round 1) | FB-5 (dev-1, qe-1) · FB-6 (dev-2, qe-2) | Found at integration. Disjoint files (`assign.test.tsx` and `app.css`), so they run in parallel; each is merged after its own QE pass. Integration QE is repeated after both merge. |

FB-2 is larger than 150 lines (19 test rewrites plus new tests); it cannot be split because one FB must own `assign.test.tsx` end to end (design.md, Risks).

## 1. FB-1 · dev-1 · [ui] Domain row helpers
- [x] 1.1 Tests written and seen failing
- [x] 1.2 Implementation green
- [x] 1.3 QE passed (qe-1)
- [x] 1.4 Merged by TL

## 2. FB-2 · dev-3 · [ui] Editor: empty start, asks before closing or copying, units, moves
- [x] 2.1 Tests written and seen failing
- [x] 2.2 Implementation green
- [x] 2.3 QE passed (qe-2)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-1 · [e2e] Journeys and layout for the empty start
- [x] 3.1 Tests written and seen failing
- [x] 3.2 Implementation green
- [x] 3.3 QE passed (qe-2)
- [x] 3.4 Merged by TL

## 4. FB-4 · dev-2 · [proto] Prototype follows the editor
- [x] 4.1 Prototype edited and rebuilt (demo, Chakra)
- [x] 4.2 Implementation green (parity run recorded)
- [x] 4.3 QE passed (qe-2)
- [x] 4.4 Merged by TL

## 5. FB-5 · dev-1 · [ui] Scenario names for three existing tests (fix round 1)
- [ ] 5.1 Tests renamed and seen green
- [ ] 5.2 QE passed (qe-1)
- [ ] 5.3 Merged by TL

## 6. FB-6 · dev-2 · [ui] Copy select placeholder fits at 320px (fix round 1)
- [ ] 6.1 CSS changed and hand-checked
- [ ] 6.2 QE passed (qe-2)
- [ ] 6.3 Merged by TL

## 7. Close
- [ ] 7.1 Integration test passed (qe-1 functional, qe-2 experience)
- [ ] 7.2 Overview, log and UI spec updated
- [ ] 7.3 Report written and change archived
