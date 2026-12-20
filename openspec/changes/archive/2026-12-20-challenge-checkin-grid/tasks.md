## 1. FB-1 · dev-1 · [db] Database: challenge_days and the consistency target
- [x] 1.1 Tests written and seen failing
- [x] 1.2 Implementation green
- [x] 1.3 QE passed (qe-1)
- [x] 1.4 Merged by TL

## 2. FB-2 · dev-2 · [ui] UI plumbing: API, types, fake API, CheckinGrid component, grid CSS
- [x] 2.1 Tests written and seen failing
- [x] 2.2 Implementation green
- [x] 2.3 QE passed (qe-2)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-3 · [proto] Prototype: check-in grid, consistency seed row, target check
- [x] 3.1 Prototype edited as the card says (grid, seed row, logc, form check)
- [x] 3.2 Demo and Chakra build rebuilt
- [x] 3.3 QE passed (qe-2)
- [x] 3.4 Merged by TL

## 4. FB-4 · dev-2 · [ui] Card: grid on commit challenges, replacing the progress bar
- [x] 4.1 Tests written and seen failing
- [x] 4.2 Implementation green
- [x] 4.3 QE passed (qe-2) (browser checks not run: Đông walk-through, computed styles at 320/360/768px light and dark, focus and click; carried to integration QE 7.1)
- [x] 4.4 Merged by TL

## 5. FB-5 · dev-1 · [ui] Card: consistency grid and summary line, create form target
- [x] 5.1 Tests written and seen failing
- [x] 5.2 Implementation green
- [x] 5.3 QE passed (qe-2) (not run, carried to integration QE 7.1: 320/360px light and dark horizontal scroll; 44px form field height)
- [x] 5.4 Merged by TL

## 6. FB-6 · dev-3 · [e2e] Seed and e2e: consistency challenge for Đông, journeys, layout
- [x] 6.1 Tests written and seen failing
- [x] 6.2 Implementation green
- [x] 6.3 QE passed (qe-2) (unverified, carried to integration QE 7.1: e2e not repeated by QE because ports 5179 and 5183 were held by another checkout, the dev ran 33/33 on ports 5190 and 5193; manual look at "Chăm chỉ 30 ngày"; screenshots at 320/360/768px light and dark)
- [x] 6.4 Merged by TL

## 7. Close
- [ ] 7.1 Integration test passed (qe-1 functional, qe-2 experience), including manual check M1 (today follows Vietnam time at 00:30, trial mode between 00:00 and 06:59) and the parity run after rebuilding demo and Chakra (functional and experience done; parity run and M1 NOT run, see report.md)
- [x] 7.2 Overview, log and UI spec updated
- [x] 7.3 Report written and change archived
