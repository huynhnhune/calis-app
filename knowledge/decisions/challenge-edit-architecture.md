---
type: "Decision"
title: "How challenges are edited, deleted and cancelled in the database"
description: "Per-field edits guarded by a version number, row locks on the challenge, cancel as a stored day, and server-side hiding of penalties from older builds."
status: "stable"
tags: [challenges, architecture]
---

# Challenge edit, delete and cancel: architecture

**Context:** change `edit-challenge` (2026-12-29). The product rules are in [/decisions/edit-challenge.md](edit-challenge.md); this records how the database enforces them. The detail is in `openspec/changes/archive/2026-12-29-edit-challenge/design.md` (archived with the change).

**Decision:**
- **Edits send only changed fields.** `update_challenge(id, version, patch)` compares each field with the stored row after the create normalisation, so an unchanged locked field never trips the "started" rule.
- **One version number, bumped only by edits.** A save that carries an older version and would change something is refused (`Challenge vừa được người khác sửa. Mở lại để xem bản mới.`, stakeholder Q3 (b)). Joins, leaves, check-ins, delete and cancel neither bump nor check it. A stale save that would change nothing succeeds, so a retry after a lost response does not trip.
- **Row locks.** Edit, delete and cancel lock the challenge `for update`. Join, leave, check-in and the after photo lock it `for share`, always before any member row. A join can no longer slip between a type change's participant check and its write.
- **Cancel is a stored fact** (`cancelled_on`, `cancelled_by`), never derived from the dates and never by moving `end_day`. Every reader caps "today" at the cancel day.
- **Older builds.** The cancel refusal contains `not running`, so older builds show a text they already know. `commit_progress` returns no row for a cancelled challenge, so older builds hide the commit progress block and never print a penalty. New clients read `challenge_commit_progress`.

**Rejected:**
- Whole-form saves: they silently revert another editor's fields.
- Timestamps as the version: equality is fragile.
- SERIALIZABLE isolation: every caller would need a retry loop.
- A status enum, and moving `end_day` on cancel: the second rewrites history.

**Cost:** about 60 lines of form fields repeated in `ChallengeEditForm.tsx`. One extra function (`challenge_commit_progress`) kept beside `commit_progress` while older builds exist.

Related: [/decisions/edit-challenge.md](edit-challenge.md), [/decisions/commit-challenge.md](commit-challenge.md), [/decisions/challenge-checkin-grid.md](challenge-checkin-grid.md), [/decisions/architecture.md](architecture.md).
