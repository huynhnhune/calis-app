---
type: "Decision"
title: "Business rules live in Postgres"
description: "Web and iOS clients share one rule set enforced by the database."
status: "stable"
tags: [architecture]
---

# Business rules live in Postgres

**Decision (2026-11-28):** Streaks, weekly counts, commitment progress, schedule effectiveness, privacy filtering and permissions are implemented as SQL functions, views and row-level security in Supabase Postgres. Clients render data and call RPCs.

**Why:** the iOS app planned for later must behave identically without re-implementing rules in Swift, and no client can bend a rule.

**Consequences:**
- Every rule has a database test (PGlite, see [/decisions/process.md](/decisions/process.md)).
- "Today" is computed in the group's time zone, `Asia/Ho_Chi_Minh`.
- Multi-table writes go through RPCs in one transaction.
- Monorepo: `apps/web`, `packages/domain`, `supabase/`, `openspec/`, `knowledge/`.
