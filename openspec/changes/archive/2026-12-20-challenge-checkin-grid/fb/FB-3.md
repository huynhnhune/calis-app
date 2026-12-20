# FB-3 · Prototype: check-in grid, consistency seed row, target check
Dev: dev-3 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 3.1, 3.2, 3.3, 3.4 · Depends on: none
## Goal
Make the same change in `prototype/index.html` as the app gets (grid replaces the commit bar, consistency grid, consistency seed challenge, target check), then rebuild the demo and the Chakra build.
## Scenarios
No new test: the prototype has no unit tests. This FB mirrors, for the prototype, the scenarios `Grid replaces the progress bar`, `Consistency challenge shows the grid`, `Consistency summary line shows the target`, `Old consistency challenge without a target`, `Create form asks for a consistency target` and `Check-in marks today in the grid` (owned by FB-4/FB-5/FB-6 for the app). Parity run that counts: the one at integration, after FB-6 (the app seed) is merged. A parity run in this FB shows `group-challenges` differing; that is expected and is not a QE fail.
## Contract (copied from design.md › Prototype)
1. Seed: add to `challenges` after `c3`:
   ```js
   {id:'c-chk',name:'Chăm chỉ 30 ngày',type:'consistency',ex:null,start:off(-4),end:off(25),target:26,team:0,by:'phi',participants:['phi','dong','nhat'],progress:{phi:{v:4,days:[off(-4),off(-3),off(-2),off(-1)],last:off(-1)},dong:{v:2,days:[off(-4),off(-2)],last:off(-2)},nhat:{v:1,days:[off(-4)],last:off(-4)}},prevRank:{}}
   ```
   Bump `ver:12` to `ver:13` in the seed's return object and in the `s.ver===12` check (search for `ver:12` and `s.ver===12`).
2. A `checkinGrid(c, id)` helper next to `commitInfo` returns `<ol class="checkin-grid" aria-label="Ngày check-in">…</ol>`, one `<li aria-label="Ngày {n}, {dd/mm}: {label}" class="{cls}">{n}</li>` per day from `c.start` to `c.end`, with the same states, labels, classes and day numbers as the app's `CheckinGrid.tsx`:
   - checked past day → `đã check-in`, class `done`; unchecked past day → `không check-in`, class `missed`; today unchecked → `hôm nay, chưa check-in`, class `today`; today checked → `hôm nay, đã check-in`, class `done today`; later day → `chưa tới`, class `upcoming`.
   - It reads `c.progress[id].days` and `TODAY`. Copy the app's four `.checkin-grid` CSS rules into the prototype `<style>` (they are in `apps/web/src/shared/styles/app.css` once FB-2 is merged; until then use the block below; the tokens exist in the prototype):
   ```css
   .checkin-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; }
   .checkin-grid li { aspect-ratio: 1; min-height: 22px; display: grid; place-items: center; border-radius: 8px; background: var(--surface-2); color: var(--fg); font-size: 12px; line-height: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
   .checkin-grid li.upcoming { background: transparent; box-shadow: inset 0 0 0 1px var(--line); color: var(--muted); }
   .checkin-grid li.done { background: var(--flame); color: var(--on-flame); }
   .checkin-grid li.today { outline: 2px solid var(--flame); outline-offset: 1px; }
   ```
   Before pasting, check which tokens the prototype really defines (`grep -n "\-\-surface-2\|\-\-on-flame\|\-\-flame\|\-\-line\|\-\-muted\|\-\-fg" prototype/index.html`) and use the prototype's own names and its existing small-text size; the aim is the same look as the app.
3. `vCommit`:
   - Replace the `<div class="commit-bar">…</div>` line (the one containing `cb-mark`) with `${checkinGrid(c,m.id)}`.
   - Change the line after it to `<p class="small"><b>${info.done}/${info.need} ngày</b> cần đạt · còn ${info.left} ngày</p>`.
   - Delete the `.commit-bar` CSS rules (`.commit-bar{...}`, `.commit-bar .bar{...}`, and any `.cb-mark` rule).
4. `vChallenge` consistency branch: when `joined`, insert before `${logUI}` `<div class="sec-h"><h3>Tiến độ của bạn</h3></div>${checkinGrid(c,m.id)}<p class="small"><b>${(mp.days||[]).length}${c.target?'/'+c.target+' ngày</b>':' ngày</b> đã check-in'}</p>`. Use the variable that holds the member's progress there (the design calls it `mp`; read the function and use the existing name).
5. In `case 'logc':` also do `if(c.type==='consistency'){p.days=p.days||[];if(!p.days.includes(TODAY))p.days.push(TODAY)}`.
6. In the challenge form submit (`else if(kind==='challenge'){`): when `type==='consistency'` and `!(Number.isInteger(+val('cf-target'))&&+val('cf-target')>0)`, set `ui.err='Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.'`. Insert it as an `else if` after the `!parts.length` branch and before the `else{` that creates the challenge. (The form's `cf-target` input already exists, default 1000, so the default passes.)
7. Rebuild: `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`, then restart a :5183 preview only if one was started by hand.
## Files
Edit: `prototype/index.html` · Generated (committed, by the build commands): `demo/index.html`. `prototype/chakra/dist/` is git-ignored: rebuild it, do not commit it. Touch nothing else.
## Pattern to follow
In `prototype/index.html`: `commitInfo` (day counting), `vCommit` and `vChallenge` (view functions), the existing `.profile-strip` rules (look). Copy the string style of neighbouring lines.
## Test setup
None (no unit tests). Manual run: `export PATH=/usr/local/bin:$PATH && python3 scripts/build_demo.py` and open `demo/index.html` in a browser.
## Steps
1. No test file. Make the edits in the order of the Contract. Commit each part as it works: `feat(FB-3): <short>`; the final commit includes `demo/index.html` after the rebuild.
2. Run the commands below and open the demo to check the Reach path.
## Commands
Build: `export PATH=/usr/local/bin:$PATH && python3 scripts/build_demo.py && npm run build -w @calis/chakra-prototype` · Parity (informational in this wave): `export PATH=/usr/local/bin:$PATH && npm run visual:compare -w @calis/web -- --workers=1`
## Reach
Open `demo/index.html` (or the :5183 build) → member Đông (the switcher) → tab Nhóm → Challenge → "Thử thách 23 ngày"; then → back → "Chăm chỉ 30 ngày"; then as Phi Le (leader) → Challenge → "+" new challenge form.
## Acceptance (QE checks each line)
- [ ] "Thử thách 23 ngày" as Đông: an `ol` named `Ngày check-in` with 23 `li`; no element with title starting `Mốc`; no `.commit-bar`; the line reads `12/23 ngày cần đạt · còn 10 ngày`.
- [ ] "Chăm chỉ 30 ngày" as Đông: 30 `li`; cells 1 and 3 `đã check-in`, cell 2 `không check-in`, cell 5 `hôm nay, chưa check-in`, cell 6 `chưa tới`; line `2/26 ngày`; no status pill.
- [ ] Tapping `Check-in hôm nay` on "Chăm chỉ 30 ngày" turns cell 5 to `hôm nay, đã check-in` and the line to `3/26 ngày`.
- [ ] Cell visuals (computed style in the browser, light and dark, at 320 and 360px): a checked `li` has `background-color` equal to the computed `background-color` of a `.profile-strip i.done` on the Tôi tab (read both); today has `outline` 2px solid in the same colour; `.upcoming` has `background-color` transparent and a 1px inset line; missed has the same `background-color` as the Tôi strip's empty day. Font size of the numbers is at least 11px. At 320px a 30-day grid is 3 rows of 10 with no horizontal scroll.
- [ ] Form as leader: type `Kiên trì (số ngày)`, target `0` → error `Challenge chăm chỉ cần mục tiêu là số ngày nguyên lớn hơn 0.`; target `26` → the challenge is created.
- [ ] Seed `ver` is 13 and the old saved state (ver 12) is dropped (reload with a stale localStorage shows the new challenge).
- [ ] `git diff --stat` lists only `prototype/index.html` and `demo/index.html`.
## Rules that apply
- CLAUDE.md › Prototype: every UI or trial-data change gets the same change in `prototype/index.html`; bump the seed `ver`; rebuild demo and Chakra; compare the app against the Chakra build or `demo/index.html`, never the raw prototype.
- Design D6/D7: cells are read-only list items, never buttons; no ✓, no orange for missed.
