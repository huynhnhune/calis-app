## Why

The stakeholder (2026-12-19), showing a screenshot of a 30-day challenge card from another app: "ở challenge có màn hình check in tương tự vầy k" (does our challenge have a check-in screen like this?), then: "đưa orchestration đánh giá xem có nên làm thêm không" (have the team assess whether it is worth adding).

The screenshot shows: a header "30-day core challenge · Day 14", the line "11 days logged. 12 more to reach the 23-day goal.", a grid of 30 day cells (checked days show a ✓ on dark green, today has an outline, future days are muted with their number) and a full-width "Check in today" button.

What the app has today (`ChallengeCard` in `apps/web/src/features/community/Challenges.tsx`, spec `challenges`): a `Check-in hôm nay` button for a joined, running commit or consistency challenge; for a commit challenge, a progress bar with a marker at the minimum and the line `x/y ngày cần đạt · còn n ngày`. It shows **how many** days are done, not **which** days.

### Assessment (PO)

- **Gain:** the grid adds one fact the card lacks: which days were checked in and which were missed. For a daily habit like "Core 30 ngày" (75%, 23 of 30 days), seeing the gaps and the run of ✓ is the motivation the screenshot is about; the count alone does not show a pattern.
- **Overlap:** the progress bar says the same count as the grid would. `docs/ui-spec.md` says a fact appears once per screen, so the grid should replace the bar, not sit next to it (open question 2).
- **Cost:** small. Every check-in day is already stored (`challenge_entries`, one row per member and day, readable by the group under RLS); `commit_progress` already counts days done, elapsed and left. No new table or column is expected; the SA decides whether the day states come from a new read function so the rule stays in the database.
- **Recommendation:** build it for commit challenges, replacing the bar.
- **Stakeholder (GATE 1, 2026-12-19):** build it ("Làm"), replace the bar ("Thay"), and give consistency challenges the grid too ("Cả hai loại"); a checked-in day follows the app's current design ("đồng bộ với thiết kế của app hiện tại"); the consistency line is "x/mục tiêu ngày"; rejoining keeps earlier data. BR approved ("Duyệt"). Answers are in `spec-review.md`.

## What Changes

- On the page of a commit or consistency challenge the member has joined, under `Tiến độ của bạn`, a grid shows one cell per day of the challenge in date order, each in one of five states: `đã check-in`, `không check-in` (a past day without a check-in), `hôm nay, chưa check-in`, `hôm nay, đã check-in`, `chưa tới`. A commit card reads, in order: status pill, grid, the line `x/y ngày cần đạt · còn n ngày`, `Check-in hôm nay`. A consistency card has no pill: grid, the line `{x}/{target} ngày`, `Check-in hôm nay`. Leaving a consistency challenge hides the grid; rejoining keeps earlier check-ins and the days away read `không check-in`.
- The create form asks for `Mục tiêu (số ngày)` on a consistency challenge: required, a whole number above 0; the database rejects a consistency challenge without one. A consistency challenge created earlier without a target reads `{x} ngày đã check-in` (proposed default, for the SA to confirm).
- Look (stakeholder: match the app's current design): a checked-in day is filled with the flame colour and today is outlined in flame, as the Tôi tab's week strip (`.profile-strip`) does; a missed day is neutral; every day is shown, in wrapping rows.
- While the days load the card shows `Đang tải ngày check-in…`; if they fail to load, an alert shows the error and check-in still works. The grid appears right after joining, without a reload.
- Days before the member joined show as missed: the commitment rate already counts them (`commit_progress` counts elapsed days from the start day, not from joining).
- Checking in with the existing `Check-in hôm nay` button turns today's cell to `hôm nay, đã check-in`; a failed check-in leaves it unchecked, shows the error and keeps the button.
- The grid is read-only (cells are not buttons): tapping a cell checks in nothing and undoes nothing. Check-ins stay "today only", as the database enforces.
- The grid shows only the viewer's own days.
- Decided (Q2): on a commit challenge the progress bar with its minimum marker is removed; the status pill (`Đang thực hiện` / `Đã đạt yêu cầu` / `Không thể đạt n%`) and the line `x/y ngày cần đạt · còn n ngày` stay.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `challenges`: adds the check-in day grid of commit and consistency challenges and a required target for new consistency challenges, its day states, its read-only rule and who sees it.

## Impact

- Web: `ChallengeCard` in `apps/web/src/features/community/Challenges.tsx`; the challenge API (`shared/api/supabaseApi.ts`, `local/localApi.ts`, `types.ts`) needs the viewer's check-in days for a challenge, which it does not load today (it loads only today's entries).
- Database: no new table or column; `create_challenge` must reject a consistency challenge without a whole-number target above 0 (the `target` column already exists). The SA decides whether the day states come from a new SQL function (business rules live in Postgres) or from `challenge_entries` read directly.
- UI rules: `docs/ui-spec.md` lists day cells at 44px. A 30-day grid at 320px cannot fit 44px cells in rows of 7 or 10 with the 11px text floor in mind unless the cells are not tappable; the SA decides layout and whether a read-only cell is held to the tap-target rule (it is not tappable).
- Prototype: `prototype/index.html` gains the grid in `vCommit` and in the consistency branch of `vChallenge`; its seed already has fitting data ("Thử thách 23 ngày": Đông has 12 check-ins from 13 days ago to 2 days ago, yesterday missed, today open; "Core 30 ngày"). The grid prints only the day number and state, both derived from fields the seed already has (start, end, check-in days), so no seed field is added. No consistency challenge is running in either seed (the trial seed's starts in 7 days and carries `target: 26`), so the consistency grid is seen only in tests unless the TL adds a running one. Demo and Chakra builds are rebuilt, visual parity rerun.
- Trial seed (`apps/web/src/shared/api/local/seed.ts`) already has the same two commit challenges; no change expected for commit.

## Out of scope

- Checking in for a past day (backfill), or undoing a check-in.
- A grid for total or progress challenges.
- Limiting a consistency target to the number of days in the challenge (not asked; a target above the day count is accepted).
- Adding a target to existing consistency challenges that have none.
- Seeing another participant's grid, including the leader seeing members' grids.
- Changing the summary wording to the screenshot's ("11 days logged. 12 more to reach the 23-day goal.") or adding a "Day 14" header; the existing line `x/y ngày cần đạt · còn n ngày` stays.
- A grid on the challenge list row (`ChallengeRow`) or on the Tôi tab tile.
- Changing how the rate counts days before joining.
- Notifications or feed posts about the grid.

## Open questions

None open. All answered at GATE 1 (2026-12-19); see `spec-review.md`. One proposed default is left for the SA to confirm: an old consistency challenge without a target reads `{x} ngày đã check-in`.
