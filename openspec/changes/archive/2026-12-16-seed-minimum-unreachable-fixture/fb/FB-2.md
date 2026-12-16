# FB-2 · Prototype seed: "Thử thách 23 ngày", ver 12, demo and Chakra rebuild
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 2.1, 2.2, 2.3, 2.4 · Depends on: none

## Goal
Make the prototype seed contain the same challenge as the app, bump the seed version so stored states rebuild, and regenerate `demo/index.html` and the Chakra build.

## Scenario / test name
- Minimum no longer reachable (specs/challenges/spec.md): prototype parity only. No automated test is written in this FB; QE checks the screen by hand (Acceptance) and the TL runs `visual:compare` at integration.

## Contract (verbatim from design.md)
Same data as the app: name `Thử thách 23 ngày`, commit, min rate 96%, start `T − 13`, end `T + 9`, penalty `Bao nước cả nhóm một buổi`, no lesson, only Đông, 12 check-in days `T − 13` … `T − 2`, `last` = `T − 2`.

Insert exactly (inside `challenges`, between the `c-core` object and the `c1` object):
```js
    {id:'c-min',name:'Thử thách 23 ngày',type:'commit',ex:null,start:off(-13),end:off(9),target:0,team:0,by:'phi',minRate:.96,lesson:null,
     penalty:'Bao nước cả nhóm một buổi',
     participants:['dong'],progress:{dong:{v:12,days:Array.from({length:12},(_,j)=>off(-13+j)),before:'sample',last:off(-2)}},prevRank:{}},
```

## Files
Create: none · Edit: `prototype/index.html`, `demo/index.html` (generated, do not hand-edit) · Touch nothing else. `prototype/chakra/dist` is git-ignored build output; do not add it.

Line numbers checked against `git show HEAD:prototype/index.html` on 2026-12-16 (all matched design.md):
1. Line 800 is the end of the `c-core` object (`…prevRank:{}},`); line 801 starts `{id:'c1',`. Insert the block above as new lines between them.
2. Line 854: `return{ver:11,` → `return{ver:12,` (after the insert these lines move down by 3).
3. Line 860: `s.ver===11` → `s.ver===12` (same shift).
Find them by text, not by number, once the insert is done.
4. Run, from the repo root:
   ```bash
   export PATH=/usr/local/bin:$PATH
   python3 scripts/build_demo.py
   npm run build -w @calis/chakra-prototype
   ```
   `build_demo.py` rewrites `demo/index.html`; commit it.

## Pattern to follow
The `c-core` object (index.html 796-800): same keys, same progress shape `{v, days:[iso…], before:'sample', last}`. `off(n)` is the date helper already used in the array.

## Steps
1. Edit `prototype/index.html` (insert, `ver:12`, `s.ver===12`). Commit: `feat(FB-2): prototype seed Thử thách 23 ngày, ver 12`
2. Run both builds; commit the regenerated `demo/index.html`. Commit: `chore(FB-2): rebuild demo`

## Commands
```bash
export PATH=/usr/local/bin:$PATH
python3 scripts/build_demo.py
npm run build -w @calis/chakra-prototype
git diff --stat HEAD~2 -- prototype demo
```
Do not run `visual:compare` (the TL does at integration). If a :5183 preview was started by hand, it does not pick up new hashed assets; restart it only if you started it.

## Reach
Open `demo/index.html` (or `prototype/index.html` through its normal static route) → as Đông → Nhóm → Challenge → "Thử thách 23 ngày".

## Acceptance (QE checks each line)
- [ ] The prototype seed has exactly one new challenge `c-min` right after `c-core`; every other seeded row is unchanged (`git diff` shows only added lines plus the two `11 → 12` edits in `prototype/index.html`).
- [ ] `ver:12` and `s.ver===12` both present; no remaining `ver:11` or `ver===11`.
- [ ] As Đông, the challenge shows the pill `Không thể đạt 96%` and the penalty line `Hình phạt: Bao nước cả nhóm một buổi.` (no "undefined").
- [ ] Its progress line reads `12/23 ngày · cần 23 ngày · còn 10 ngày · tỉ lệ hiện tại 92%`.
- [ ] Order of running challenges: Core 30 ngày, Thử thách 23 ngày, then the month's Push-up and Treo xà lâu hơn. Đông's profile tile still headlines Core 30 ngày.
- [ ] A browser that stored a `ver:11` state rebuilds to the new seed (clear nothing by hand: reload once).
- [ ] `demo/index.html` differs from HEAD (regenerated) and contains `Thử thách 23 ngày`; `git status` is clean after both builds apart from the committed files.
- [ ] Only `prototype/index.html` and `demo/index.html` changed.

## Out of scope
- Any app code, e2e test or `seed.ts` (FB-1). Any other prototype data, wording or layout change.
- The 92% (prototype) vs 86% (app ranking) difference: existing behaviour.
- `visual:compare` and the final `npm run check` (TL, integration).

## Rules that apply
- CLAUDE.md › Prototype: same change in `prototype/index.html`, bump seed `ver` when sample data changes, then rebuild demo and Chakra.
- Compare against the Chakra build or `demo/index.html`, never the raw prototype.

## Lessons block (request)
In your final report, end with `Lessons:` with up to 3 lines from this job only: a Problem (symptom, cause, prevention), a Decision (options, why) or a Learned point (file or command it came from). Write `none` if nothing happened.
