# FB-3 · Prototype: edit, delete and cancel a challenge
Dev: dev-3 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 3.1–3.4 · Depends on: none
## Goal
Mirror in the prototype what the app will show for editing, deleting and cancelling a challenge, then rebuild the demo and the Chakra build.
## Scenarios (test names, exact)
This card owns no spec scenario. It mirrors the app's UI states (texts below). Parity is judged by the visual run at integration, not by this card, because the app screens (FB-4, FB-6, FB-10, FB-11) are cut in later waves.
## Contract (copied from design.md, only what this FB needs)
### UI states (exact texts)

**Leader controls, `ChallengeLeadControls({ c, onDeleted })`**, mounted on the challenge page right after `</header>` (FB-6). It renders nothing unless `leads(me.role)` and `leadActions` allows something.

Buttons row (`div.row`):
- `Sửa challenge` (`btn`) when `edit` is set;
- `Xóa challenge` (`btn`, `tone="danger"`) when `canDelete`;
- `Hủy challenge` (`btn`, `tone="danger"`) when `canCancel`.
- The row is hidden while the edit form is open.
- `Sửa challenge` is disabled while `useIsFetching({ queryKey: ['challenges'] }) > 0`, so the form never opens on a stale version.

**Edit form, `ChallengeEditForm({ c, mode, onClose })`**, a `Panel` with `aria-label="Sửa challenge"` and `<h3>Sửa challenge</h3>`.
- `mode` is fixed when the form opens. A form that stays open past midnight keeps its fields, and the database judges the save.
- **`upcoming`:** the create form's fields in the same order and with the same labels, filled with `draftOf(c)`. When `c.participants > 0`, the `Loại` select is disabled and `<p className="small muted">Đã có người tham gia nên không đổi được loại challenge.</p>` follows it. The `Bắt đầu` input gets `min={today}`.
- **`running`:** only `Tên challenge`, `Mô tả` and `Phần thưởng`, under `<p className="small muted">Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.</p>`.
- **Buttons:** `Lưu thay đổi` (`btn pri`) and `Hủy` (`btn`).
  - `Lưu thay đổi` is disabled when `!draftValid` or while saving (`loading`).
  - An empty patch closes the form with no call.
- **Saving:** `api.updateChallenge(c.id, c.version ?? 0, patch)`.
- **Success:**
  1. Set the cached `['challenges']` entry for `c.id` to the patched values and the returned version (`qc.setQueryData`).
  2. Invalidate `['challenges']`.
  3. Close the form.
- **Error:** `<p className="err" role="alert">{errorText(e)}</p>` inside the form. The input is kept, and **no** invalidation runs: a refetch would replace the page of a deleted challenge and hide the message.
- **`Hủy`:** closes the form and invalidates `['challenges']`, so reopening shows the newer version.
- **Unsaved input (Q4 (a)):** kept only in component state. `Hủy`, `← Tất cả challenge`, another tab or a reload drop it, with no warning.

**Delete dialog:** `ConfirmDialog` with:
- `title="Xóa challenge này?"`;
- body `{n} người đã tham gia sẽ mất đăng ký.` (n = `c.participants`), or `Chưa ai tham gia.` when n is 0;
- `confirmLabel="Xác nhận xóa"`, `cancelLabel="Thôi"`, `loading` while pending.
- Error: an `err` paragraph in the body, and the dialog stays open.
- Success: close, invalidate `['challenges']`, then `onDeleted()`, which returns to the list.

**Cancel dialog:** `ConfirmDialog` with:
- `title="Hủy challenge này?"`;
- body `Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.`;
- `confirmLabel="Xác nhận hủy"`, `cancelLabel="Thôi"`.
- Error as for delete. Success: close and invalidate `['challenges']`.

**Cancelled challenge (FB-6, `Challenges.tsx`):**
- **List:**
  - `statusOf` becomes `challengeStatus`, so a cancelled challenge folds into `Đã kết thúc (n)`.
  - Its row's pill is `<StatusBadge className="pill">Đã hủy</StatusBadge>` in place of `Còn n ngày` or `Đã kết thúc`.
  - No progress bar.
- **Page:**
  - `cancelled = isCancelled(c)`; `running` = in range and not cancelled; `ended` = `today > endDay` and not cancelled.
  - The header pill `challenge-kind` loses the `good` class when cancelled.
  - `<span className="pill">Đã hủy</span>` goes beside it, unless the viewer is a commit participant with progress (then the status pill reads `Đã hủy`).
  - The first line of the article is `<p className="small muted">Dữ liệu được giữ lại, không ai bị phạt.</p>`.
- **Commit participant:**
  - The status pill is `Đã hủy` (never `Đã đạt yêu cầu`, `Đang thực hiện` or `Không thể đạt…`).
  - The line reads `${p.done}/${p.need} ngày cần đạt · còn 0 ngày`; `daysLeft` is 0 from the database.
  - The two result lines (`Challenges.tsx:146-147`) are not rendered.
- **Hidden when cancelled:** the join section, `Check-in hôm nay`, `Ghi`, `Rời challenge` and the after-photo picker.
- **Still shown:** the grid, the ranking, `Ảnh cam kết của thành viên` and the team progress.
Decision after QE (Team Lead): the prototype's edit form has no participant checkboxes (the create form has them; the app has none and no scenario allows editing participants). Commit `dce3c7c`. Merged with it.
## Files
Edit: `prototype/index.html`, `demo/index.html` (generated: do not hand-edit; run `python3 scripts/build_demo.py`) · Touch nothing else. The Chakra build output (`prototype/chakra/dist`) is not tracked; `prototype/chakra/src/main.jsx` needs no edit unless the build fails.
Seed `ver` stays 14: no sample-data change (do not add a cancelled sample challenge).
## Pattern to follow
`formChallenge()` and `vChallenge()` / `vCommit()` in `prototype/index.html` (a `ui.*` flag, a `data-act` handler in the big `switch`, the `.modal-bg > .card.modal[role=dialog]` pattern near the `pdno` / `pdok` buttons for a confirm dialog, `isLeader()` for the leader check). Keep the prototype's own look; use the app's texts from the Contract for labels and messages.
## Test setup
- No unit tests. Check by hand in a browser on a local static server (`python3 -m http.server <free port> -d prototype`): as the leader, open an upcoming challenge: `Sửa challenge` and `Xóa challenge`; a running one: `Sửa challenge` and `Hủy challenge`; an ended one: neither. A member sees none.
- Edit form for an upcoming challenge: the create form's fields filled with the saved values and `Lưu thay đổi`, `Hủy`. For a running one only the name, description and reward with the line `Challenge đang chạy: chỉ sửa được tên, mô tả và phần thưởng.`
- Delete asks `Xóa challenge này?` (body `{n} người đã tham gia sẽ mất đăng ký.` or `Chưa ai tham gia.`; buttons `Xác nhận xóa`, `Thôi`) and removes the challenge. Cancel asks `Hủy challenge này?` (body `Dữ liệu được giữ lại và không ai bị phạt. Không hoàn tác được.`; `Xác nhận hủy`, `Thôi`) and marks the challenge cancelled in `S` (a `cancelled` flag, no `ver` bump).
- A cancelled challenge: in the list it sits in the ended fold with the pill `Đã hủy`; its page shows `Đã hủy`, the line `Dữ liệu được giữ lại, không ai bị phạt.`, no join, no check-in, no `Rời challenge`, no penalty text.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/edit-challenge/FB-3 change/edit-challenge` (agent worktrees start from `origin/main`; the branch MUST start from `change/edit-challenge`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(edit-challenge)` commits.
1. Edit `prototype/index.html` as in Test setup. Keep every other screen unchanged. Commit: `feat(FB-3): prototype edit, delete and cancel challenge` (there is no test commit: a prototype has no test, say so in the commit body).
2. `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`. Commit the regenerated `demo/index.html` as `chore(FB-3): rebuild demo`. If a :5183 preview was started by hand it must be restarted (tell the TL; do not kill other vite processes).
## Commands
Test: none (prototype; the parity run is `npm run visual:compare -w @calis/web -- --workers=1` at integration, after FB-4, FB-6, FB-10 and FB-11) · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] `git diff --stat change/edit-challenge...HEAD` lists only `prototype/index.html` and `demo/index.html`.
- [ ] `python3 scripts/build_demo.py` and `npm run build -w @calis/chakra-prototype` both finish without error.
- [ ] In the prototype in a browser at 360px wide and 768px, light and dark: the edit form, the delete dialog and the cancel dialog show no horizontal scroll, and every text of the Contract's UI states section appears exactly (copy them with search).
- [ ] The seed `ver` is still `14` (`grep -n "ver===14" prototype/index.html`).
- [ ] `npm run typecheck` is green.
## Rules that apply
- Prototype follows the app: every app UI change also goes into `prototype/index.html`, then rebuild the demo and the Chakra build (CLAUDE.md › Prototype).
- Spec and database rules win over prototype looks.
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what the neighbouring files already have (a one-line `/** */` on an exported function is fine); the file header `// spec:` line is required.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
