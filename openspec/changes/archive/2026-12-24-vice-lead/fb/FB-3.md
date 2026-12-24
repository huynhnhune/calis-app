# FB-3 · Prototype follows the vice lead
Dev: dev-3 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 3.1–3.4 · Depends on: none

## Goal
Mirror the vice lead role in `prototype/index.html`, then rebuild the demo and the Chakra prototype.

## Scenarios (test names, exact)
None own a test here: the prototype has no named scenario tests. The scenarios it mirrors are owned by FB-2, FB-4, FB-5 and FB-6 (`Trial picker marks the vice lead` among them). Which parity run counts: the `visual:compare` run at integration, after the app FBs are merged (it times out on this Mac, CLAUDE.md › Known failing tests; record that, it is not a failure).

## Contract (design.md › Prototype)
Changes in `prototype/index.html`:
- `isLeader` (the line `const isLeader=`) accepts `vice_lead`: `me().role==='leader'||me().role==='vice_lead'`.
- The member detail (`viewmem`, the view with `← Thành viên`) gains, for the leader only (`me().role==='leader'`) and not on the leader's own detail, a button `Đặt làm vice lead` / `Thôi vice lead` (label by the member's role). It sets the member's `role` to `vice_lead` or `member` at once, no confirm, and re-renders. The `Từng thành viên` list (`mem-plan` rows) shows ` · Vice lead` (`<span class="small muted"> · Vice lead</span>`) after the name when the member's role is `vice_lead`.
- The profile level line (`<p class="lvl">`) reads `Vice lead · Nhóm …` for a vice lead (`Trưởng nhóm · ` stays for the leader). The Lịch shortcut label (`<span class="lab">Trưởng nhóm</span>` on the `leadgive` card) reads `Vice lead` for a vice lead.
- The trial picker option suffix: ` (vice lead)` for `vice_lead` (the line with ` (trưởng nhóm)` stays for the leader).
- `Ảnh chỉ bạn và anh Phi Le xem được` becomes `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được` (both occurrences: the join text `Ảnh chỉ bạn và anh Phi Le xem được, không đăng lên bảng tin.` and the before-photo label `Ảnh chỉ bạn và anh Phi Le xem được.`; keep the rest of each sentence).
- No seed change: the seed `ver` stays 13.

## Files
Edit: `prototype/index.html`
Rebuilt by commands (commit what they change): `demo/index.html`, `prototype/chakra/` sources are not edited by hand (`prototype/chakra/dist` is git-ignored).
Touch nothing else.

## Pattern to follow
The existing leader branches in `prototype/index.html`: `isLeader()` uses, the `viewmem` detail view, the trial picker line (`sel.innerHTML=S.members.map…`).

## Test setup
None (no test files). Check by hand in the browser: the Chakra build on :5183 after the rebuild.

## Steps
1. Edit `prototype/index.html`. Commit: `feat(FB-3): prototype vice lead`
2. Run `python3 scripts/build_demo.py` and `npm run build -w @calis/chakra-prototype`; commit `demo/index.html` if it changed: `chore(FB-3): rebuild demo`
(No test commit: there is no test file in this lane; the QE checks by hand.)

## Commands
Build: `export PATH=/usr/local/bin:$PATH && python3 scripts/build_demo.py && npm run build -w @calis/chakra-prototype`
Parity (QE runs once, may time out): `npm run visual:compare -w @calis/web -- --workers=1`
Test: none for this lane · Type check: `npm run typecheck`

## Reach
- Trial picker (top bar) → `Phi Le (trưởng nhóm)` → Giao bài → Thành viên → `Xem hồ sơ Đông` → `Đặt làm vice lead`.
- Then picker → `Đông (vice lead)` → tab Giao bài is present; Tôi shows `Vice lead · Nhóm …`.

## Acceptance (QE checks each line)
- [ ] As Phi Le, the member detail of Đông has `Đặt làm vice lead`; pressing it turns the button into `Thôi vice lead` and the list row reads `Đông · Vice lead`.
- [ ] Phi Le's own detail has no such button; as Đông the detail has no such button.
- [ ] The picker lists `Đông (vice lead)` after appointing and `Phi Le (trưởng nhóm)` is unchanged.
- [ ] As Đông: Giao bài tab present, Tôi level line `Vice lead · Nhóm Trung cấp`, Lịch shortcut label `Vice lead`; as Leo: no Giao bài tab.
- [ ] The two photo-privacy texts read `Ảnh chỉ bạn, trưởng nhóm và vice lead xem được` (grep the file: no `anh Phi Le xem được` left).
- [ ] `demo/index.html` was rebuilt and contains `Đặt làm vice lead`.
- [ ] The built Chakra prototype (:5183) shows the same at 360px, light and dark, screenshots opened.
- [ ] The parity run result is written down (pass, or the timeout noted as environmental).

## Rules that apply
- CLAUDE.md › Prototype: same change, then `build_demo.py`, then Chakra build, then parity.
- Compare against the Chakra build or `demo/index.html`, never the raw prototype.
- Seed `ver` stays 13.
