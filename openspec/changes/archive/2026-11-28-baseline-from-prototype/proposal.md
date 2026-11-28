## Why

The Calis Lê Văn Tám prototype went through about thirty review rounds with the group leader and is now the agreed behaviour. Before production code exists, that behaviour must become a written contract so the web app, the database and the future iOS app are built and tested against the same rules.

## What Changes

- Establish the first set of specifications for the training app, derived from the reviewed prototype (`prototype/index.html`, demo `v4`).
- Specify ten capabilities: membership, training calendar, park sessions, workout library, workout assignment, daily log, challenges, community, profile and notifications.
- Rules that must hold for every client (streaks, weekly counts, commitment progress, schedule effectiveness, privacy, permissions) are specified as system behaviour, to be enforced by the database.

## Capabilities

### New Capabilities

- `membership`: Group, roles, levels, invite codes and joining.
- `training-calendar`: Personal training days, daily confirmation (park, self, rest), weekly counts and streaks.
- `park-sessions`: Fixed and extra group sessions, RSVP, check-in, cancellation with a reason.
- `workout-library`: Exercises, combos and lessons organised in five sections.
- `workout-assignment`: Assigning workouts to a level or a person for one or many days, and the leader's planning view.
- `daily-log`: Ticking, skipping with a reason, completing a day and keeping an immutable history.
- `challenges`: Total, progress, consistency and commitment challenges, rankings, penalties and private photos.
- `community`: Feed events, reactions, comments, pokes and the group album.
- `profile`: Fitness tests, body metrics with privacy, skills, strengths and the leader's member view.
- `notifications`: Reminders and alerts delivered as push notifications.

### Modified Capabilities

None — this is the first set of specifications.

## Impact

- New monorepo: `supabase/` (schema, row-level security, functions, database tests on PGlite), `packages/domain` (pure presentation logic), `apps/web` (React PWA).
- Knowledge bundle `knowledge/` records the decisions behind these requirements.
- Open decisions (skill verification, challenge penalty, member levels, environments) stay out of this change and are tracked as drafts in `knowledge/decisions/`.
