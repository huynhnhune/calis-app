# FB-3 · Prototype: Tải về in the photo view
Dev: dev-2 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 3.1, 3.2, 3.3, 3.4 · Depends on: none
## Goal
Mirror the new button and note in the prototype's photo view and rebuild the demo, as CLAUDE.md › Prototype requires.
## Scenarios (test names, exact)
None: the 13 scenarios are tested in the app (FB-1, FB-2). This card is checked by the acceptance lines. The parity run that counts is the one at integration (the photo view is not in the screenshot set, so parity is by reading the demo).
## Contract (copied from design.md)
In `prototype/index.html`, the photo view `lbHtml` (search `class="lightbox" data-act="closeview"`) for an album photo (`ph`, not `isCover`):
- After `<p class="small">…</p>` add `<p class="small">Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.</p>` (not for the cover).
- In `<div class="row">` put `<button class="btn sm" data-act="dlph" data-id="${ph.id}">Tải về</button>` first, before the `Xóa ảnh` button and `Đóng`, for album photos only (the cover keeps `Gỡ ảnh nhóm` and `Đóng`).
- In the click handler's `switch`, next to `case 'delph':`, add `case 'dlph':{const ph=S.media.album.find(x=>x.id===id);if(ph){const a=document.createElement('a');a.href=ph.url;a.download='calis-lvt-'+String(ph.id).replace(/[^a-zA-Z0-9]/g,'').slice(0,8).toLowerCase()+'.jpg';document.body.appendChild(a);a.click();a.remove()}break}`. The lightbox container has `data-act="closeview"`: read how the handler picks the target (`closest('[data-act]')`) and confirm a click on `Tải về` does not also close the view; if it would, keep the view open by `return`ing the way the other inner buttons do.
No seed data changes: no `ver` bump.
## Files
Edit: `prototype/index.html`, `demo/index.html` (regenerated, do not hand-edit) · Touch nothing else. `prototype/chakra/` has no photo view of its own (it loads the prototype): its build output is not tracked.
## Pattern to follow
The `delph` button and case in the same file.
## Test setup
None (no automated test). Preview: `npm run build -w @calis/chakra-prototype`, then open `demo/index.html` in a browser.
## Steps
1. Edit `prototype/index.html`. Commit: `feat(FB-3): Tải về in the prototype photo view`
2. `export PATH=/usr/local/bin:$PATH && python3 scripts/build_demo.py && npm run build -w @calis/chakra-prototype`. Commit the regenerated `demo/index.html`: `chore(FB-3): rebuild demo`
(`visual:compare` is not run here: it runs once at integration.)
## Commands
Test: none (prototype, no unit test) · Type check: none · Lint: none (no linter)
## Reach (for the Acceptance lines)
Open `demo/index.html` → Nhóm tab → Album tab → tap a photo thumbnail → the photo view. For a cover: the Nhóm header image.
## Acceptance (QE checks each line)
- [ ] An album photo view shows the note once and the buttons `Tải về`, then `Xóa ảnh` only for the owner (Leo), then `Đóng`; at 320 and 360 px the buttons fit without horizontal scroll and each is at least 44px high; light and dark.
- [ ] Tapping `Tải về` triggers a download of `calis-lvt-<up to 8 characters>.jpg` and the view stays open; tapping `Xóa ảnh` still deletes.
- [ ] The cover view shows no `Tải về` and no note.
- [ ] `git diff --stat` lists only `prototype/index.html` and `demo/index.html`.
- [ ] The demo contains the new text: `grep -c "Ảnh tải về là bản đã thu nhỏ" demo/index.html` is at least 1.
## Rules that apply
- CLAUDE.md › Prototype: the same change as the app, then `build_demo.py` and the Chakra build; compare against the demo or Chakra build, never the raw prototype.
