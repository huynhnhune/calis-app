---
type: "Decision"
title: "New members join with an invite code"
description: "No manual database inserts."
status: "stable"
tags: [membership, security]
---

# Member invite

**Decision (2026-11-26):** The leader creates a code (for example `LVT-7Q2K`) valid for seven days; creating a new one invalidates the old. A new member signs in with Google ([/decisions/google-sign-in.md](/decisions/google-sign-in.md), 2026-12-16; until then the text said "by email") and enters the code; a database function validates it and adds them at level `base`. Only the very first leader is created by hand.
