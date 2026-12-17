---
type: "Concept"
title: "Roles"
description: "What a leader and a member can do."
status: "stable"
tags: [product, permissions]
---

# Roles

| Capability | Member | Leader |
|---|---|---|
| Confirm a day (park / self / rest), tick, skip with reason, complete | ✓ | ✓ |
| Choose own training days (effective tomorrow) | ✓ | ✓ |
| RSVP and check in to park sessions | ✓ | ✓ |
| Join challenges, react, comment, poke | ✓ | ✓ |
| Assign workouts to a level or a person, for many days | | ✓ |
| Manage lessons and combos | | ✓ |
| Set the fixed park schedule, add or cancel sessions (with a reason) | | ✓ |
| Change members' levels and override their training days | | ✓ |
| Create invite codes | | ✓ |
| See a member profile: training data always, body metrics per the member's privacy | | ✓ |
| See commitment-challenge photos | own | all participants |

There is exactly one leader per group in version 1. Permissions are enforced by row-level security; see [/decisions/architecture.md](../decisions/architecture.md).
