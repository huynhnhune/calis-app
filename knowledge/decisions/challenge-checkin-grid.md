---
type: "Decision"
title: "Check-in day grid on commit and consistency challenges"
description: "A read-only grid of the viewer's own check-in days on commit and consistency challenges; consistency challenges get a required day target."
status: "stable"
tags: [challenges]
---

# Check-in day grid

**Asked (2026-12-19):** the stakeholder showed a 30-day challenge card from another app (a grid of days, ✓ on checked days, today outlined) and asked the team to assess whether to add it (change `challenge-checkin-grid`).

**Decided by the stakeholder (2026-12-19):**
- Build it: "Làm (Recommended)".
- On a commit challenge the grid replaces the progress bar: "Thay (Recommended)".
- Commit and consistency challenges both get the grid: "Cả hai loại". Total and progress challenges get none.
- How a checked-in day looks: "đồng bộ với thiết kế của app hiện tại". Read by the orchestrator as the existing done/today style of the Tôi tab's week strip (`.profile-strip`): a checked-in day filled with the flame colour, today outlined in flame; no ✓, no green.
- A missed day looks neutral (no warning orange); long challenges show every day in wrapping rows.
- A consistency challenge's summary line: "x/mục tiêu ngày", so it reads `{x}/{target} ngày`. Every new consistency challenge therefore needs a target number of days, a whole number above 0, set by the leader when creating it.
- Leaving and rejoining a consistency challenge: "Giữ dữ liệu cũ, ngày vắng hiện không check-in (Recommended)".
- The BR: "Duyệt (Recommended)".

**Rules that follow (approved with the BR):**
- Cells read `đã check-in`, `không check-in`, `hôm nay, chưa check-in`, `hôm nay, đã check-in` or `chưa tới`; today keeps its own mark after the check-in.
- Days before joining read `không check-in`, because the rate already counts them ([commit-challenge.md](commit-challenge.md)).
- The grid is read-only (no backfill, no undo) and shows only the viewer's own days; the data stays readable within the group, as the ranking is.

**Proposed default, for the SA to confirm:** a consistency challenge created before this change without a target shows `{x} ngày đã check-in`.
