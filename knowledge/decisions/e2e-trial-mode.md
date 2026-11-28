---
type: "Decision"
title: "End-to-end tests run the real database in the browser"
description: "Trial mode boots the same migrations in PGlite inside the page; Playwright drives it on a phone-sized screen."
status: "stable"
tags: [testing, process]
---

# End-to-end tests and trial mode

**Decision (2026-11-28):** The app has a trial mode (`VITE_LOCAL_DB=1`, `npm run dev:local`). Instead of Supabase it starts PGlite in the browser, applies the same migrations as production (except the Supabase-only ones), seeds the ten-member group, and signs in as a chosen member. A small bar at the top switches between members.

Playwright tests drive trial mode on a 360–390px phone screen in Chromium. They follow whole journeys across screens (confirm, train, skip with a reason, complete; leader cancels a session; join a challenge with a photo) and check the layout rules of [/decisions/ui-spec.md](/decisions/ui-spec.md).

**Why:** Docker is not available, and the free plan has one Supabase project per environment ([/decisions/dev-environments.md](/decisions/dev-environments.md)). Running the real SQL keeps the business rules under test end to end, as in [/decisions/architecture.md](/decisions/architecture.md). What trial mode does not cover — Supabase Auth email, Storage policies, Web Push delivery — is checked by hand on the dev project before a release.

Trial mode is also how Phi Le can try a build without accounts. It keeps data in memory, so a reload starts over.
