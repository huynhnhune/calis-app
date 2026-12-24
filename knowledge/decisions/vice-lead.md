---
type: "Decision"
title: "Vice lead: who, how many, what it may do"
description: "The stakeholder's answers for the vice lead role: the leader appoints, no limit, the same functions as the leader except handover and the leader's own level and days."
status: "stable"
tags: [product, membership, permissions]
---

# Vice lead: who, how many, what it may do

**Context:** change `vice-lead`. The stakeholder asked on 2026-12-23 for a second account that does what Phi Le does when he is busy, and said the leader handover (`hand_over_leader`) stays a database step. Approved at GATE 1 on 2026-12-23. How it is built: [/decisions/vice-lead-permissions.md](vice-lead-permissions.md).

**Decision:** a member can be a vice lead. A vice lead uses every leader screen and function, except appointing vice leads, handing over the leader role, and changing the leader's own level or training days.

| Q | Answer |
|---|---|
| Q1 who appoints | The leader, in the app (Giao bài › Thành viên › the member › `Đặt làm vice lead` / `Thôi vice lead`). No database step. |
| Q2 may a vice lead appoint | No. Only the leader appoints or returns a vice lead. |
| Q3 label | `Vice lead` (Tôi, the Lịch shortcut, the member list mark, the trial picker `(vice lead)`). |
| Q4 how many | No limit. |
| Q5 where and how | The member detail, applied at once with no confirm. |
| Q6 commitment photos | The vice lead sees them, like the leader. |
| Q7 order and self-chosen days | A vice lead is listed by join date like a member; their own days still show as self-chosen. |
| Q8 role lost while writing | Saving is refused, the workout stays on screen; the app learns the role on the next role read (return to the app, tab switch after 30 s, reload). |
| Q9 seed | No vice lead in the sample data; in trial mode sign in as Phi Le and appoint one. |
| Q10 leader's level and days | A vice lead may not change them. Text: `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` |
| D1 permission texts | A refused leader function shows `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`; a refused appoint shows `Chỉ trưởng nhóm làm được việc này.` |
| D2 copy | `Chỉ trưởng nhóm và vice lead giao bài.`; the notification settings name the vice lead. |
| D3 two editors | The last save wins between leader and vice lead, with no warning. |
| 2026-12-23 level defaults | A vice lead may set a level's default days (`set_level_plan`), even for the leader's level; a leader without his own plan then follows the new default. |

**Handover:** `hand_over_leader` stays owner-only (database). Handing over to a vice lead makes them the leader; the other vice leads keep their role.
