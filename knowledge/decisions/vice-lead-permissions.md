---
type: "Decision"
title: "Vice lead permissions through a widened is_leader"
description: "Vice leads are a third member_role value; is_leader accepts them, so every leader check follows, and a strict is_group_leader guards appointing and the leader's own level and days."
status: "draft"
tags: [architecture, membership]
---

# Vice lead permissions through a widened is_leader

**Context:** change `vice-lead`. The stakeholder (2026-12-23) asked for a vice lead who can do what the leader does when Phi Le is busy, except hand over the leader role ("việc này phải vào DB để chuyển"). Today 30 call sites check `require_leader()` or `is_leader(group)`: 26 functions and 4 policies, 2 of them storage policies.

**Stakeholder answers (GATE 1, 2026-12-23) that shape it:**
- The leader appoints and returns vice leads in the app (Q1); vice leads appoint nobody (Q2).
- There is no limit on how many (Q4).
- Vice leads see commitment-challenge photos (Q6).
- A vice lead may not change the leader's level or training days (Q10). The text is `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`

**Decision (draft until the TL closes the change):**
- `member_role` gains the value `vice_lead`. It is added in a migration of its own, because Postgres cannot use a new enum value in the transaction that adds it.
- `is_leader(p_group)` is redefined to accept `leader` or `vice_lead`. Every leader function, row policy and storage policy calls it, so all of them follow with no edit, and so will any future one.
- A new strict helper, `is_group_leader(p_group)` (role `leader` only), guards the leader-only actions:
  - `set_vice_lead(p_user, p_on)`;
  - `guard_leader_target(p_group, p_user)`, called inside `set_level` and `leader_set_training_days`. It refuses a vice lead whose target is the leader.
- `hand_over_leader` is untouched and stays revoked from every app role.
- No uniqueness index on vice leads (Q4).

**Alternatives rejected:**
- A boolean `memberships.is_vice_lead`. It allows a leader who is also flagged vice lead, and needs a check constraint to stop it.
- Editing all 30 call sites to a new helper. The behaviour is the same, but it takes 30 edits, and the storage policies would have to be redefined in Supabase-only migrations that the tests cannot load.
- A permission table (role → action). Nobody asked for per-action control, and it adds a join to every check.

**Consequences:**
- The name `is_leader` now means "leader or vice lead"; its comment says so. New code that needs the leader alone calls `is_group_leader`.
- Error messages:
  - `only the leader can do this` stays, mapped to `Chỉ trưởng nhóm hoặc vice lead làm được việc này.`
  - Appointing raises `only the group leader can do this`, mapped to `Chỉ trưởng nhóm làm được việc này.`
  - The Q10 guard raises `the vice lead cannot change the leader's level or days`, mapped to `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.`
- `set_level_plan` (a level's default days) stays open to vice leads. Stakeholder decision, 2026-12-23 ("Cho phép"): this holds even for the leader's level, so a leader without his own plan can see his days change through the new default. Q10 protects only the leader's own level and own plan.
- Rollback is a migration that:
  - restores the old `is_leader`, `set_level` and `leader_set_training_days`;
  - drops the new functions;
  - sets every `vice_lead` back to `member`.

  The enum value stays, since Postgres cannot drop one.
