---
type: "Decision"
title: "SDD with OpenSpec, TDD, OKF"
description: "Every change follows the same steps."
status: "stable"
tags: [process]
---

# Process

**Decision (2026-11-26, made mandatory 2026-11-28):**
1. Record a new decision here in OKF and add a line to [/log.md](../log.md).
2. Write an OpenSpec change (`openspec/changes/<name>/`: proposal, tasks, spec delta with scenarios).
3. The stakeholder approves the scenarios (summarised in Vietnamese in chat).
4. Write a failing test for each scenario and see it fail.
5. Write code until it passes; refactor.
6. CI must be green: spec validation, type check, unit tests, database tests.
7. Archive the change so `openspec/specs/` reflects the system.

**Test layers:** database rules and permissions run against PGlite (Postgres in Node, no Docker); pure logic with Vitest; a few end-to-end flows with Playwright.

No feature code is written without a scenario and a failing test.
