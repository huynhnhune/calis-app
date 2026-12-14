## Why

Found by a full user-role QA (2026-12-15), asked for and pre-approved by the stakeholder the same day. On the Nhóm tab the comment toggle (`Bình luận`, `Bình luận <n>`) shares the class `react` with the emoji reaction pills, so it is 40px tall. `docs/ui-spec.md` §3 allows 40px only for reactions (emoji pills); every other tappable is at least 44px. A Playwright audit at 320px found 13 comment toggles at 40px. The existing layout audit did not catch it because it exempts every `.react` from the 44px rule.

## What Changes

- The comment toggle becomes at least 44px tall (app and prototype); the four emoji reaction pills stay 40px.
- The layout audit exempts only the emoji pills, and a new e2e check measures the Nhóm feed at 320px.
- No behaviour, wording, order, aria attribute or business rule changes; no scenario is added (looks only; rule: ui-spec §3 and app-shell "Mobile layout / Narrow phone").
