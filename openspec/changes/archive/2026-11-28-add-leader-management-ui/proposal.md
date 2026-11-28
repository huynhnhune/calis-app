## Why

The database already enforces every leader rule (lessons, combos, schedule, levels, training-day overrides, member view), but the web app only lets the leader assign workouts and create invite codes. The leader still needs a database console for everything else.

## What Changes

- Library screen: create, edit, duplicate and delete lessons (five sections) and combos.
- Members screen: list members; open a member to see attendance, tests, skips with reasons and body metrics as the member shares them; change level and override training days.
- Park sessions screen (leader): change the fixed weekly schedule and add extra sessions.
- Level defaults: set the default training days per level.
- Database: a function listing a member's recent skipped exercises for the leader.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `profile`: the leader member view gains a scenario for recent skipped exercises.

## Impact

- `supabase/migrations`: one new function `member_skips`.
- `apps/web`: new Library and Members panels in the leader screen, schedule settings in the park sessions screen, new API methods.
