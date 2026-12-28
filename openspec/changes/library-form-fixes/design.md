## Decisions

- **Combo row:** a grid `minmax(0,1fr) 70px 44px`, aligned at the bottom so a wrapped label does not shift a control. Same columns as the prototype's `.crow`.
- **Blocker text:** same pattern as Giao bài (`rowProblem`, `isCount` from `@calis/domain`), one reason at a time: name or code, then the rows from the top. A row without an exercise blocks instead of being ignored: a library entry is reused many times, so a silent gap costs more.
- **Drafts:** kept in memory per query client in `keptWork.ts`, beside the workout, with the user's id; `forgetWork` (sign-out, losing the leader role) drops them. They are not written to session storage on iOS and sign-out does not ask about them.
- **16px:** the rule itself came with `fix-app-feedback`; this change adds the e2e check that keeps it, and room for three digits in Giao bài's number boxes.
- **Error boundary:** one around the active screen, keyed by tab so another tab starts clean, and one around the app. The only action is reloading the page: rendering again with the same cached data would fail again.
