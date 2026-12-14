## Wave plan

Three devs, two QEs. FBs in the same wave share no file. A wave starts only after the FBs it depends on are merged by the TL.

| Wave | FBs | Why |
|---|---|---|
| 1 | FB-1 (dev-1, qe-1) · FB-4 (dev-2, qe-2) | FB-1 is the pure helpers FB-2 imports. FB-4 (prototype) has no dependency and touches disjoint files. |
| 2 | FB-2 (dev-3, qe-2) | The editor imports FB-1 (`@calis/domain` `rows.ts`), so FB-1 must be merged first. It owns `AssignScreen.tsx`, `assign.test.tsx` and `app.css` alone. |
| 3 | FB-3 (dev-1, qe-2) | The e2e journeys run against the real editor, so FB-2 must be merged first. |

FB-2 is larger than 150 lines (19 test rewrites plus new tests); it cannot be split because one FB must own `assign.test.tsx` end to end (design.md, Risks).

## 1. FB-1 · dev-1 · [ui] Domain row helpers
- [ ] 1.1 Tests written and seen failing
- [ ] 1.2 Implementation green
- [x] 1.3 QE passed (qe-1)
- [x] 1.4 Merged by TL

## 2. FB-2 · dev-3 · [ui] Editor: empty start, asks before closing or copying, units, moves
- [ ] 2.1 Tests written and seen failing
- [ ] 2.2 Implementation green
- [x] 2.3 QE passed (qe-2)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-1 · [e2e] Journeys and layout for the empty start
- [x] 3.1 Tests written and seen failing
- [x] 3.2 Implementation green
- [x] 3.3 QE passed (qe-2)
- [x] 3.4 Merged by TL

## 4. FB-4 · dev-2 · [proto] Prototype follows the editor
- [ ] 4.1 Prototype edited and rebuilt (demo, Chakra)
- [ ] 4.2 Implementation green (parity run recorded)
- [ ] 4.3 QE passed (qe-2)
- [ ] 4.4 Merged by TL

## 5. Close
- [ ] 5.1 Integration test passed (qe-1 functional, qe-2 experience)
- [ ] 5.2 Overview, log and UI spec updated
- [ ] 5.3 Report written and change archived
