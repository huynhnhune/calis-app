# Lessons learned: building the Calis Lê Văn Tám app

**Last updated:** 2026-12-08 (version 0.5.1)

What we learned taking a group training app from a brainstorm (2026-11-25) to version 0.5.1 (2026-12-08), written so the next app starts from it. The prototype-stage rules are explained with diagrams in [app-building-playbook.html](app-building-playbook.html); this file adds what the build stage taught and puts everything on one page.

## Checklist for the next app

1. **Prototype first.** One HTML file with sample data, reviewed until it settles. Only decisions that survive the reviews go into specs.
2. **UI spec on day one**, with: one type scale and an 11px floor, 44px tap targets, colour means state, and "say a fact once per screen".
3. **Every change in the same order:** decision (OKF) → scenario (OpenSpec) → failing test → code → green check → archive. A change in *behaviour* always gets a scenario; a change in *looks only* does not.
4. **Business rules in the database**, clients only display. A trial mode that runs the real migrations in the browser makes end-to-end tests and demos possible without Docker or accounts.
5. **One source for anything that lives in two places** (icons, tokens, sample data), generated, with a test that fails when copies drift. Sample data goes through the same functions users call.
6. **Version 0.1.0 and a tag from the first working build.** Commit when a piece of work is done and green; merge feature branches within days.
7. **"Done" means:** tests green, prototype and documents updated, version bumped if released, and real screenshots looked at.
8. **Decide early when the prototype retires** as the reference, or script the steps that keep it in sync.
9. **Write down environment quirks the first time they bite.**

## Build stage (2026-11-28 → 2026-12-08)

### Process

| Lesson | What happened | Next time |
|---|---|---|
| The process drifts during UI polish | Giao bài was rebuilt in 0.5.0 and 0.5.1 (one editor, drafts kept across tabs, asking before replacing) without an OpenSpec change. `openspec/specs/workout-assignment/spec.md` is unchanged since 2026-11-28 and has no scenario about drafts; the new rules live only in `docs/ui-spec.md` §5. | Decide up front which changes need a scenario (behaviour: yes; looks only: no) and keep to it when moving fast. |
| Commit small, merge early | No commit for ten days, then one commit of 81 files (+9,701 lines). `main` still stops at 2026-11-28; the feature branch is not merged. | Commit each finished, green piece of work; keep branches short-lived. |
| Version from day one | The first version number (0.5.0) came after almost two weeks. | Start at 0.1.0 with a tag as soon as a build runs. |
| Write the definition of done | Every UI change also meant: edit the prototype, bump the seed version, rebuild the demo and the Chakra build, rerun visual parity, update the overview and log. The prototype step had to be requested by the user. | Keep the list in the repo (or a script) from the start so nobody has to remember it. |

### One source of truth

| Lesson | What happened | Next time |
|---|---|---|
| Hand copies drift | A tree icon copied by hand into the prototype lost part of its path. Fixed by generating prototype icons from the app's list, with a test that fails on drift. | Generate every shared asset (icons, tokens, sample data) from one place. |
| Two UIs double every change | The prototype and the React app are two implementations of the same screens, kept in line by hand. | Choose a point (e.g. visual parity reached) after which the app is the reference and the prototype stops being updated, or automate the sync. |
| Share the sample data | The remaining 1–12% pixel difference between app and prototype is mostly different seed data. | One seed for prototype, trial mode and tests. |

### Testing

| Lesson | What happened | Next time |
|---|---|---|
| Real SQL in the browser pays off | Trial mode runs the production migrations on PGlite: end-to-end tests without Docker, and the leader can try a build without an account. | Build the same thing early in the next app. |
| Check the checker | The first visual baselines captured the prototype at desktop width (no viewport tag), so every comparison was meaningless. Earlier, an audit reported zero issues on a blank page. | Open the screenshots before trusting any number a tool reports. |
| Sample data must obey the rules | Seeded check-ins dated before a challenge's start made the ranking show 200%. Real data cannot do this, because only `log_challenge` writes entries. | Seed through the same functions users call, not raw inserts. |
| Snapshot before a restyle | The Chakra restyle broke icon sizes, bold numbers, the disabled button's contrast and the member picker; they were found only by comparing old and new. | Capture baselines before a big visual change and compare right after it. |

### Interface design

| Lesson | What happened | Next time |
|---|---|---|
| Say a fact once per screen | The rule arrived on 2026-12-07 and needed a pass over all four tabs and the prototype. | Put it in the UI spec on day one. |
| Never lose what the user is writing | The Giao bài draft took two releases: 0.5.0 kept it when changing day, 0.5.1 when leaving the tab or screen. | For every form, decide at design time what happens to unsaved input on tab switch, navigation and reload. |
| Forms explain themselves | A disabled button shows its reason underneath; days about to be replaced are listed first; deleting asks inline. | Make these three the default for every editor. |

### Environment

- Node lives in `/usr/local/bin`, which Claude's shell did not have on its PATH.
- Parallel Playwright runs time out when the Mac is busy; `--workers=1` passes.
- A preview server started by hand does not pick up new hashed assets; restart it after a build.

Each cost one round of debugging. Record such quirks in the README the first time.

## iOS shell change (2026-12-20 → 2026-12-21)

- A scenario that only restates behaviour the old code already has is marked "already holds" in the card; otherwise the dev's test is green before the feat and the red-first rule cannot be shown.
- A stub in the test commit (signatures only) is allowed so tests fail on assertions, not on a missing import; the feat commit replaces it.
- A script that re-runs a seed for a fixed user id must be run twice in PGlite while designing; per-person rows keyed by that id collide.
- Under jsdom `import.meta.url` is not a file URL; tests that read repo files use `resolve(process.cwd(), …)` (cwd is `apps/web`).

## Challenge polish change (2026-12-29)

- A layout check that counts text lines measures the text with a `Range`, never the box of a flex item (the box stays one line high while the text wraps inside it).
- A layout check counts only after it has been seen red: remove the CSS, run it, restore the CSS.
- A rule that exists in the form and in the database needs the same trigger condition in both: the edit form and `update_challenge` apply the target rule only when the type, target, start or end changes; a form that checked every save refused to rename an older challenge.

## Prototype stage (2026-11-25 → 2026-11-28)

Summarised from [app-building-playbook.html](app-building-playbook.html), which has the examples.

**Product and UX**
- Name the key screen and its primary job; put two levels of detail behind it.
- Show only what needs a decision now; never show what everyone already knows.
- No empty disclosures: a "Details" button must open something worth opening.
- Every number follows the date, person or filter on screen.
- Colour means state, never role.
- One word, one meaning; rename before it spreads into specs.
- Let members serve themselves; the leader keeps an override.
- Rules must not be gameable: changes that affect scoring take effect later; remove loopholes instead of adding exceptions.
- Every opt-out (skip, cancel, rest) carries a short reason that the planner sees.
- Sensitive data follows the owner's choice and defaults to private.
- History never rewrites itself: snapshot what was done when it was done.
- Reward completion and show progress at a glance.
- Standard metric names stay English; the interface speaks the users' language.

**Engineering**
- Rules live in the database; clients render data and send intents, so web and iOS cannot disagree.
- Folders, specs, tests and knowledge files share one name per capability.
- Start on free tiers and know their ceilings; add keep-alive and backups the free tier lacks.
- Two environments (dev and prod) rebuilt from migrations in Git.
- New members join with an invite code checked by the database, never manual inserts.

**Quality**
- Test every screen at every width (320–1280px) and in both themes for overflow, contrast, errors and blank screens.
- "Zero issues" can mean a blank page; always detect errors and empty screens.
- Never share class names between components.
- Probe every numeric rule in the spec (text size, tap height) on every screen and role.
- Reference test data by id, not by position.

**Working agreements**
- Documents in English, chat in Vietnamese.
- Prototype before product, shared as a link.
- Open questions are tracked as drafts until the stakeholder decides, never guessed.
- Each demo release is a commit plus a tag.
- Outward actions (publish, push, share) happen only when asked.

## Still to apply in Calis

- Done 2026-12-13 (change `document-assigning-behaviour`): add an OpenSpec change with scenarios for the current Giao bài behaviour so `workout-assignment` matches the code.
- Done 2026-12-14 (PR #3): merge `feature/leader-photos-push-e2e` into `main`.
