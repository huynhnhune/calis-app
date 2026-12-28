## Why

On an iPhone the combo form squeezed the exercise select to 74px (0px left for its text) beside a 212px number box. A review of the live web app (197 leader screen states at five phone widths) found related faults in the library forms: rows without an exercise are dropped on save without a word, blank or negative numbers are sent (the database refuses them with a generic message, and turns a lesson's blank reps into 1), and going to another tab drops the form. It also found inputs under 16px, which iOS Safari zooms into, and no error boundary, so one render error blanks the whole app.

The stakeholder received the findings on 2026-12-24 and asked for them to be fixed on 2026-12-25.

## What Changes

- Combo rows give the exercise the width and keep both controls on one line, as the prototype already does.
- The lesson and combo editors name the first thing to fix under a disabled save button instead of dropping rows or sending wrong numbers.
- A lesson or combo being written stays until the page reloads, as the workout editor's does.
- Text inputs and selects are 16px.
- An error on one screen shows a message there; the navigation stays.

## Capabilities

### Modified Capabilities
- `workout-library`: complete rows only, drafts kept, readable combo rows.
- `app-shell`: form text size, contained screen errors.

## Impact

`apps/web/src` (LibraryPanel, AssignScreen, keptWork, App, main, app.css), e2e layout checks, prototype input size. No database change. Giao bài still ignores rows without an exercise, as its spec says.
