# FB-4 · Prototype: target limit, shorter type name, leave dialog, layout
Dev: dev-3 · QE: qe-2 · Wave: 1 · Lane: [proto] · Tasks: 4.1–4.4 · Depends on: none
## Goal
Mirror the five items in the prototype, then rebuild the demo and the Chakra build.
## Scenarios (test names, exact)
This card owns no spec scenario. It mirrors the app's states (texts below). Parity is judged by the visual run at integration (the app screens are cut in other FBs of this change).
## Contract (copied from design.md, only what this FB needs)
### Prototype (`prototype/index.html`)

- **Type names:** the create form's `cf-type` options (the line with `<select id="cf-type">`) and the edit form's `typeOpts` (`const typeOpts=`) read `Cam kết (ảnh trước/sau)` for commit. The other prototype type names stay as they are.
- **Date rows:** the `cf-start`/`cf-end` and `ef-start`/`ef-end` labels sit in a `div` with class `row date-row`. Add the CSS rule of D3.
- **Member count, long names:** the same CSS rules for the prototype's `.ch-n` and its cover bar counterpart, found by the text `thành viên` near the group cover. The cover bar markup gets `group-cover-count` if it uses a flex row.
- **Target line:** the same line under the consistency target, on `input` events.
- **Leave dialog:** `Rời challenge` (the `data-act="joinc"` button when joined) opens the same dialog the prototype uses for `Hủy challenge`, with the leave texts.
- **Seed:** no change; `ver` stays.
- **Rebuild:** `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype`, then `npm run visual:compare -w @calis/web -- --workers=1`.

### CSS (`apps/web/src/shared/styles/app.css`)

- Line 134: `.group-cover-bar` gains `flex-wrap: wrap;`.
- Add after line 134: `.group-cover-count { flex: 1 0 auto; white-space: nowrap; }`
- Line 145: `.ch-n` gains `overflow-wrap: anywhere; min-width: 0;`.
- Line 19, after `.screen-head`: add `.screen-head h2 { overflow-wrap: anywhere; }`
- Add after line 22 (`.row`): `.date-row > .field { flex: 1 1 158px; }`
## Files
Edit: `prototype/index.html`, `demo/index.html` (generated: run `python3 scripts/build_demo.py`, never hand-edit) · Touch nothing else. The Chakra build output is not tracked. The seed `ver` stays 14.
## Pattern to follow
The prototype's own `Hủy challenge` confirm dialog (`.modal-bg > .card.modal[role=dialog]`, search `aria-label="Hủy challenge này?"`) and its handlers; `formChallenge()`, the edit form (`typeOpts`, `ef-start`), `vChallenge()`.
## Test setup
- No unit tests. Check by hand in a browser on a local static server (`python3 -m http.server <free port> -d prototype`), at 320, 360, 375 and 390 px, light and dark.
- Prototype texts to use (the app's): type name `Cam kết (ảnh trước/sau)`; line `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).` under the consistency target, on `input` events, with the save button disabled; leave dialog `Rời challenge này?`, body `Bạn sẽ không còn trong bảng xếp hạng. Kết quả đã ghi vẫn được giữ và được tính lại nếu bạn tham gia lại.`, buttons `Thôi` and `Xác nhận rời`.
## Steps
0. Setup, once: `cd` into your worktree, `export PATH=/usr/local/bin:$PATH`, then `git checkout -B fb/challenge-polish/FB-4 change/challenge-polish` (agent worktrees start from `origin/main`; the branch MUST start from `change/challenge-polish`), then `npm ci --prefer-offline --no-audit` (about 5 s; ignore the esbuild and fsevents warning). Check `git log --oneline -3` shows the `docs(challenge-polish)` commits.
1. Edit `prototype/index.html` as the Contract says. Before adding a class name `grep -n "date-row\|group-cover-count" prototype/index.html` must find nothing. Keep every other screen unchanged. Commit: `feat(FB-4): prototype target limit, leave dialog and layout` (no test commit: a prototype has no test; say so in the commit body).
2. `python3 scripts/build_demo.py`, then `npm run build -w @calis/chakra-prototype`. Commit the regenerated `demo/index.html` as `chore(FB-4): rebuild demo`. A :5183 preview started by hand must be restarted (tell the TL; do not kill other vite processes).
## Commands
Test: none (prototype; parity run `npm run visual:compare -w @calis/web -- --workers=1` at integration) · Type check: `npm run typecheck` · Lint: none (no linter)
## Acceptance (QE checks each line)
- [ ] `git diff --stat change/challenge-polish...HEAD` lists only `prototype/index.html` and `demo/index.html`; `python3 scripts/build_demo.py` and `npm run build -w @calis/chakra-prototype` finish without error and leave the tree clean.
- [ ] Layout acceptance (QE opens the screens in trial mode: `npm run dev:local -w @calis/web -- --port <free port> --strictPort --bypass-lock`, in the background, stopped by task, never `pkill`; fresh browser context; signed in as Phi Le: `/?as=Phi%20Le#group`). Screenshots at 320, 360, 375 and 390 px, light and dark, are OPENED and compared with the sentence of the spec; each report line says what was seen. In the prototype: the date fields of the create and edit forms show the whole year (stacked at 320 px, side by side from 360 px); the type select reads `Cam kết (ảnh trước/sau)` whole; a 300-character name does not scroll the list or the page sideways; `10 thành viên` (or the prototype's member count) stays on one line at 320 px; the leave dialog and the target line show the texts above exactly.
- [ ] The seed `ver` is still `14` (`grep -n "ver===14" prototype/index.html`); `npm run typecheck` is green.
## Rules that apply
- Test names equal the scenario names above, character for character. No `.skip`, no `.only`, no `console.log`, no new TODO. Each test file starts with its `// spec:` header.
- Touch no file outside `## Files`. A file you want to change that is not listed: stop and tell the TL.
- No comments in code beyond what neighbouring files already have (a one-line `/** */` on an exported function is fine).
- Before adding a CSS class name, `grep -rn "<name>" apps/web/src prototype/index.html`: it must find nothing (`date-row` and `group-cover-count` were checked on 2026-12-29).
- A layout check measures the rendered box (`getBoundingClientRect`, `scrollWidth`) and is seen RED before the fix; a screenshot is opened and compared with the sentence of the spec, and says whether a value is cut inside a date or select field.
- Database tests: a timeout (`HookTimeoutError`, `TestTimeoutError`) is not a verdict; rerun that file alone. Only an assertion error, or a timeout that repeats on a quiet machine, is a failure.
- Trial state survives a reload inside one browser context (checked 2026-12-29): do not assume a reload re-seeds; a fresh seed needs a new context. A dev server on another port needs `--bypass-lock`.

