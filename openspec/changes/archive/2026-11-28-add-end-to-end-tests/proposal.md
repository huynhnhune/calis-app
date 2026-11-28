## Why

Database, domain and component tests each check one layer. Nothing yet proves that a member can go through a whole day in a real browser on a phone-sized screen, or that the layout rules hold on every tab.

## What Changes

- Trial mode: `VITE_LOCAL_DB=1` runs the production migrations in PGlite inside the page, seeds the group and lets you switch members.
- Playwright end-to-end tests on a phone viewport: member day, leader cancels a session, challenge with a before photo, album photo resized to 1600px, layout rules on every tab.
- New `app-shell` capability for navigation, mobile layout and trial mode.
- CI runs the end-to-end tests.

## Capabilities

### New Capabilities

- `app-shell`: tabs, mobile layout rules and trial mode.

### Modified Capabilities

None.

## Impact

- `apps/web/src/shared/api/local/` (PGlite boot, seed, `localApi`), `apps/web/e2e/`, `apps/web/playwright.config.ts`, scripts `dev:local` and `e2e`, CI step.
- Knowledge: [/decisions/e2e-trial-mode.md](../../../knowledge/decisions/e2e-trial-mode.md).
