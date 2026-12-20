# Spec review: challenge-checkin-grid

Reviewer: SA · 2026-12-19 · Verdict: **fix-first** (6 PO fixes, 4 questions for the stakeholder) · PO fixes 1–6 done 2026-12-19, questions open

Read: `proposal.md`, `specs/challenges/spec.md`, `knowledge/decisions/challenge-checkin-grid.md`, `knowledge/decisions/commit-challenge.md`, `openspec/specs/challenges/spec.md`, the glossary diff, `supabase/migrations/20261128000700_challenges.sql`, `20261128001700_prototype_workflows.sql` (`leave_challenge`, `log_challenge`), `20261128000100_membership.sql` (`app_today`), `apps/web/src/shared/api/supabaseApi.ts` and `local/localApi.ts` (`challenges()`), `apps/web/src/shared/api/local/seed.ts`, `apps/web/src/features/community/Challenges.tsx`, `apps/web/src/features/profile/ProfileScreen.tsx`, `docs/ui-spec.md`.

Claims in the PO's assessment that hold against the code:
- Every check-in day is stored: `challenge_entries (challenge_id, user_id, day)`, primary key per member and day; `log_challenge` writes only `app_today()` and only while the challenge runs (`prototype_workflows.sql:149-172`).
- `commit_progress` counts elapsed days from `start_day`, not from joining, and leaves today out until it is checked in (`challenges.sql:130-145`). So "days before joining show as missed" and "today is its own state" match the rate.
- The client loads only today's entries (`supabaseApi.ts:185`, `localApi.ts:165`); a new read is needed.
- A commit challenge cannot be left (`leave_challenge` raises for `commit`, `prototype_workflows.sql:66`), so the "left, then rejoined" case does not arise.
- The seed's "Thử thách 23 ngày" matches the scenarios: start today−13, end today+9 (23 days), Đông checked in today−13 to today−2 (days 1–12), day 13 missed, today is day 14; `need = ceil(0.96 × 23) = 23`, `12 + 10 < 23`, so the pill reads `Không thể đạt 96%` (`seed.ts:112-116`, `188`).
- The current `challenges` spec says nothing about the progress bar, so an ADDED block is enough; nothing is quietly reversed.

## Findings

### 1. fix-first · "Days before joining show as missed"
Evidence: the scenario says "Core 30 ngày" started three days ago and Leo joins today. The seed starts "Core 30 ngày" two days ago (`seed.ts:110`), and Leo is not a participant (`seed.ts:172`, members Phi Le, Nhật, Đài, Đông). A test that uses the named challenge cannot reach the stated facts.
Fix: either drop the seeded name ("a 30-day commit challenge that started three days ago") or use the seed as it is: "GIVEN Đông takes part in "Core 30 ngày", which started two days ago, and has no check-ins · THEN cells 1 and 2 read `không check-in` and cell 3 reads `hôm nay, chưa check-in`". The second also gives the e2e a real path.

**Done (PO, 2026-12-19):** the GIVEN no longer names the seeded challenge: "a 30-day commit challenge started two days ago and Leo joins it today · THEN cells 1 and 2 read `không check-in` and cell 3 reads `hôm nay, chưa check-in`". The seeded path (Becky joining "Core 30 ngày") is the new scenario "Grid appears right after joining" (item 6).

### 2. fix-first · "Grid shows only my own days", "Check-in marks today in the grid", "Checked-in today survives reload", "Failed check-in leaves today unchecked"
Evidence: all four use Leo in "Core 30 ngày"; Leo is not a participant in the seed (`seed.ts:172`). Nhật did check in yesterday (`seed.ts:184-187`).
Fix: use Đông (participant, no "Core 30 ngày" check-ins) or add "Leo has joined" to each GIVEN. Đông makes the "only my own days" case exact with the seed: Nhật checked in yesterday, Đông did not, Đông's cell 2 reads `không check-in`.

**Done (PO, 2026-12-19):** all four use Đông, a seeded participant of "Core 30 ngày" with no check-ins there (today is cell 3). "Grid shows only my own days": Nhật checked in yesterday, Đông did not, cell 2 reads `không check-in`. "Today follows Vietnam time" now uses Đông too.

### 3. fix-first · "Checked cells match the day count"
Evidence: the line is `done/need` (`Challenges.tsx:137`), not `done/total`. In "Thử thách 23 ngày" need equals total (23), so the scenario cannot tell a correct line from a `done/total` bug.
Fix: add or switch to a case where they differ, from the seed: "GIVEN Nhật has 2 check-ins in "Core 30 ngày" · THEN the grid has 30 cells, exactly 2 read `đã check-in` and the line reads `2/23 ngày cần đạt`". (Nhật has today−2 and today−1, `seed.ts:184-187`.)

**Done (PO, 2026-12-19):** "Checked cells match the day count" now uses Nhật in "Core 30 ngày": 30 cells, exactly 2 `đã check-in`, line `2/23 ngày cần đạt` (need differs from total).

### 4. fix-first · Requirement "Check-in day grid": today once checked in
Evidence: the four states are exclusive, so after a check-in today's cell reads only `đã check-in` and nothing says which cell is today. The screenshot keeps the outline on today. The glossary entry added by the PO names the states `đã check-in, không check-in, hôm nay, chưa tới`, which differ from the spec's `hôm nay, chưa check-in` (`knowledge/domain/glossary.md`, new row).
Fix: say whether today keeps its mark after check-in. Suggested: a fifth accessible state `hôm nay, đã check-in`, and "Check-in marks today in the grid" then reads that text. Align the glossary row with the exact state texts of the spec.

**Done (PO, 2026-12-19):** fifth state `hôm nay, đã check-in` added to the requirement (states are listed there now); "Check-in marks today in the grid" and "Checked-in today survives reload" read it; "Ended challenge has no today cell" excludes both today states. Glossary row "Lưới check-in" now lists the five state texts exactly as in the spec. Visible content of a checked cell (✓ or number) is left to Q4: the first scenario now checks accessible names `Ngày 1`…`Ngày 23`, not visible numbers.

### 5. fix-first · "Failed check-in leaves today unchecked"
Evidence: THEN "the error is shown" is not observable. The card already shows mutation errors as `p.err[role=alert]` with `errorText(e)` and re-enables the button (`Challenges.tsx:89`, `162`, `179`).
Fix: "THEN cell 14 still reads `hôm nay, chưa check-in`, an alert shows the error text and `Check-in hôm nay` can be tapped again".

**Done (PO, 2026-12-19):** THEN reads "cell 3 still reads `hôm nay, chưa check-in`, an alert shows the error text and `Check-in hôm nay` can be tapped again"; the requirement says the same.

### 6. fix-first · missing unhappy paths that follow from approved rules
Evidence: the grid needs a read the card does not make today (`supabaseApi.ts:185`); the join and check-in flows invalidate only the `challenges` query (`Challenges.tsx:89`).
Fix: add scenarios for
- **Grid loading and load failure:** while loading, an exact text (for example `Đang tải ngày check-in…`, the pattern of `Đang tải lịch sử…`, `ProfileScreen.tsx:148`); on failure, an alert with the error text while the pill, the line and `Check-in hôm nay` stay usable.
- **Grid appears after joining:** "GIVEN Becky has not joined "Core 30 ngày" · WHEN Becky joins with a before photo · THEN the grid shows 30 cells, cells 1–2 `không check-in`, cell 3 `hôm nay, chưa check-in`" (no reload).
- **Read-only, observable:** in "Tapping a past cell checks in nothing", add "the cell is not a button" so a component test can assert the role, not only the absence of a request.
- **Order on the card:** where the grid sits relative to the pill, the line `x/y ngày cần đạt · còn n ngày` and `Check-in hôm nay`. Suggested, as in the screenshot: pill row, grid, line, button.

**Done (PO, 2026-12-19):** new requirement "Check-in grid on the card" with scenarios "Card order is pill, grid, line, button" (Đông, `0/23 ngày cần đạt · còn 28 ngày`), "Grid shows a loading text" (`Đang tải ngày check-in…`), "Grid load failure keeps check-in usable" (alert with error text, no grid, pill, line and button usable) and "Grid appears right after joining" (Becky, no reload). "Tapping a past cell checks in nothing" now asserts "the cell is not a button", and the requirement says cells are not buttons.

### 7. ask · Build it at all (PO question 1)
Traced: the stakeholder asked whether it exists and asked the team to assess; no scenario is approved until this is answered. See Q1.

### 8. ask · Progress bar (PO question 2)
Evidence: the bar and its minimum marker are on the card (`Challenges.tsx:135-136`); the list row has its own bar (`Challenges.tsx:77`), which this change keeps (Out of scope). See Q2.

### 9. ask · Consistency challenges (PO question 3)
Evidence: consistency challenges check in once a day with the same button (`Challenges.tsx:160-163`); the grid would work unchanged but there is no minimum. See Q3.

### 10. ask · How a checked cell looks: ✓ or the number
Evidence: the spec says cells are "numbered 1 to N"; the screenshot replaces the number with ✓ on checked days. The visible content of a checked cell decides the component test and the prototype. See Q4.

### 11. note · "Grid shows only my own days" is a screen choice, not privacy
Evidence: `challenge_entries_read` lets every group member read every participant's entries (`challenges.sql:49-50`); the ranking already shows each participant's day count. The design will filter to `auth.uid()` in a SQL function, but the data stays group-readable. If the stakeholder takes "personal" to mean "private", that is a different change.

### 12. note · Day states belong in the database
The design should compute the states in one SQL function over `start_day..end_day` with `app_today()`, so the grid and `commit_progress` cannot disagree (checked cells = `done`), and the fake API calls the same function through PGlite.

### 13. note · 44px rule and 320px width
`docs/ui-spec.md:74` lists "day cells" at 44px; seven 44px columns need 308px plus gaps, wider than the card at 320px. Read-only cells are not tappable (ui-spec:80 applies to tappable things), but the table must say so, which is a ui-spec change (a Definition of done box). The 11px text floor still applies to the day number. A pattern to reuse: the 7-day `profile-strip` with `done` and `today` classes (`ProfileScreen.tsx:126-127`).

### 14. note · Test reach
- Past check-ins cannot be made through `log_challenge` (today only); "Checked-in days and missed days" and "Ended challenge has no today cell" need rows inserted as the seed does (`seed.ts:188`, `insertRows`), then read back through the new function.
- `app_today()` honours a pinned `app.today` that skips the time-zone conversion (`membership.sql:6-11`), so "Today follows Vietnam time" cannot be proven in a database test; it needs the client clock (`vnToday`, already tested at 01:30 in `packages/domain/src/format.test.ts:55`) or an e2e with a fixed clock.
- No seeded consistency challenge is running (the only one starts in 7 days, `seed.ts:125-128`); "Consistency challenge shows no grid" is a component test with a fixture.

### 15. note · Midnight and a second device
A card left open across midnight keeps the old "today" until it refetches, while `log_challenge` records the new Vietnam date; a check-in on another device shows only after a refetch. Both are as today with `checkedToday`; the design should refetch the grid with the challenge after a check-in and on focus.

## Questions for the stakeholder (Vietnamese)

**Q1. Lưới check-in cho challenge cam kết: có làm không?**
Hiện trang challenge cam kết chỉ cho biết đã check-in **bao nhiêu** ngày (thanh tiến độ và dòng `12/23 ngày cần đạt`), không cho biết **ngày nào** đã check-in, ngày nào bỏ lỡ.
- (a) **Làm (khuyên chọn):** thêm lưới mỗi ô một ngày như ảnh mẫu. Dữ liệu đã có sẵn, không đổi cơ sở dữ liệu; chi phí nhỏ.
- (b) Không làm: giữ thanh tiến độ và con số như hiện tại; thay đổi này đóng lại.

**Answer (stakeholder, GATE 1, 2026-12-19):** "Làm (Recommended)". Build the grid.

**Q2. Lưới check-in: thay thanh tiến độ hay giữ cả hai?**
Trên trang challenge cam kết, thanh tiến độ (có vạch mốc tối thiểu) và lưới cùng nói một điều: đã check-in bao nhiêu ngày.
- (a) **Lưới thay thanh tiến độ (khuyên chọn):** đúng quy tắc "mỗi thông tin nói một lần trên một màn hình". Mốc tối thiểu vẫn còn ở mục `Yêu cầu` và dòng `x/y ngày cần đạt`; nhãn trạng thái (`Đang thực hiện`, `Không thể đạt 96%`) giữ nguyên.
- (b) Giữ cả thanh và lưới: thấy ngay mốc tối thiểu nằm đâu trên thanh, nhưng màn hình dài hơn và lặp thông tin.
Thanh nhỏ ở danh sách challenge vẫn giữ trong cả hai cách.

**Answer (stakeholder, GATE 1, 2026-12-19):** "Thay (Recommended)". The grid replaces the progress bar and its minimum marker on the commit card; scenario "Grid replaces the progress bar" stays.

**Q3. Challenge chăm chỉ (số ngày) có lưới không?**
Challenge `Chăm chỉ (số ngày)` cũng check-in mỗi ngày một lần bằng cùng nút `Check-in hôm nay`, nhưng không có mốc tối thiểu.
- (a) **Chỉ challenge cam kết (khuyên chọn):** giống ảnh mẫu, vốn nói về mục tiêu số ngày; làm sau cho challenge chăm chỉ vẫn rẻ.
- (b) Cả cam kết và chăm chỉ: thêm vài kịch bản kiểm thử; ngày bỏ lỡ của challenge chăm chỉ không có hệ quả gì nên ô "bỏ lỡ" ít ý nghĩa hơn.

**Answer (stakeholder, GATE 1, 2026-12-19):** "Cả hai loại" (differs from the recommendation). Consistency challenges get the grid too. Spec: requirement "Grid on commit and consistency challenges"; "Consistency challenge shows no grid" became "Consistency challenge shows the grid"; new "Consistency summary line" with the PO's proposed default text `{x} ngày đã check-in · còn {n} ngày` (not yet approved) and "Leaving a consistency challenge hides the grid". Total and progress challenges still show none.

**Q4. Ô ngày đã check-in hiển thị gì?**
Ảnh mẫu thay số ngày bằng dấu ✓ trên nền xanh đậm.
- (a) **Dấu ✓ trên nền xanh, bỏ số (khuyên chọn):** giống ảnh mẫu, nhìn lướt thấy ngay chuỗi ngày đã tập; số ngày vẫn có cho trình đọc màn hình, và các ô khác vẫn hiện số.
- (b) Giữ số ngày, tô nền xanh: dễ đếm "ngày thứ mấy" hơn, nhưng ô đã làm và chưa làm khó phân biệt hơn khi nhìn nhanh.

**Answer (stakeholder, GATE 1, 2026-12-19):** "đồng bộ với thiết kế của app hiện tại" (match the app's current design). Reading recorded by the orchestrator: follow the existing done/today style of `.profile-strip` (`apps/web/src/shared/styles/app.css:293-297`): a checked-in day is filled with `var(--flame)`, today has a flame outline. No ✓ and no green as in the screenshot. Scenarios check the accessible state (`đã check-in`, `hôm nay, …`), not the colour value; the look is the SA's to design from this reading.

## Defaults to confirm in one line (Vietnamese)

- Ngày bỏ lỡ: ô trung tính có số, khác ô ngày chưa tới (nhạt hơn), **không** dùng màu cam cảnh báo. (PO câu 4)
- Challenge dài: hiện đủ mọi ngày, xuống dòng; không giới hạn tháng/tuần. (PO câu 5)
- Những ngày trước khi tham gia hiện là "không check-in", vì tỉ lệ cam kết vẫn tính những ngày đó.
- Lưới chỉ có trên trang chi tiết challenge; không thêm vào thẻ Challenge ở tab Tôi hay dòng trong danh sách.
- Mỗi người chỉ thấy lưới của mình; trưởng nhóm không xem lưới của thành viên (dữ liệu vẫn đọc được trong nhóm, như bảng xếp hạng).
- Giữ dòng `x/y ngày cần đạt · còn n ngày`; không thêm "Ngày 14" hay câu "11 days logged…" như ảnh mẫu.
- Sau khi check-in, ô hôm nay vẫn giữ viền "hôm nay" và đổi sang đã check-in.

**Answer (stakeholder, GATE 1, 2026-12-19):** confirmed: a missed day looks neutral (no warning orange); long challenges show every day in wrapping rows. The other lines above were not answered one by one; they stand as proposed defaults in the BR until the BR approval is recorded.

## BR approval (GATE 1 closed, 2026-12-19)

- "Duyệt BR lưới check-in (cả cam kết và chăm chỉ) không?" → **"Duyệt (Recommended)"**. BR approved.
- "Dòng tóm tắt của challenge chăm chỉ hiển thị thế nào?" → **"x/mục tiêu ngày"** (not the PO's `{x} ngày đã check-in · còn {n} ngày`). Spec: the consistency line reads `{x}/{target} ngày` ("Consistency summary line shows the target"); new requirement "Consistency challenge target": the target is required for a new consistency challenge, a whole number above 0, in the form and in the database. A consistency challenge created earlier without a target reads `{x} ngày đã check-in`: **proposed default by the PO, for the SA to confirm**; the stakeholder did not answer this case.
- "Thành viên rời rồi vào lại challenge chăm chỉ thì xử lý thế nào?" → **"Giữ dữ liệu cũ, ngày vắng hiện không check-in (Recommended)"**. Spec: scenario "Rejoining keeps earlier check-ins".
- Decision `knowledge/decisions/challenge-checkin-grid.md` is now `stable`.
