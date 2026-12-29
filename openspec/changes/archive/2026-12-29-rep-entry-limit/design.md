# Design: rep-entry-limit

## Context

See `proposal.md` and `specs/challenges/spec.md`. `log_challenge(p_id uuid, p_value numeric)` has its latest body at `supabase/migrations/20261128002600_edit_challenge.sql:209-235`; no later migration redefines it. Migrations up to `20261128002800` exist and are never edited. Production is at `20261128002500`; calis-dev at `20261128002700`.

## Decisions

- **D1 · The limit lives in `log_challenge`, not in a table constraint.** Entries already saved (trial mode, calis-dev) may be above 10.000 and stay. A constraint would refuse the migration or need a data fix.
- **D2 · One new migration `20261128002900_rep_entry_limit.sql`** holds `create or replace function public.log_challenge(p_id uuid, p_value numeric) returns void` with the body of `20261128002600_edit_challenge.sql:209-235`, changed by one added check and nothing else (same `language plpgsql security definer set search_path = public`, same `declare`). The migration has no grant, no revoke and no drop: the function keeps its signature, so its privileges stay (the 002600 file has none for it either; compare `git show` of both bodies before committing).
- **D3 · The check.** After the `this challenge is not running` check and before the first `select rank into before`:
  ```sql
  if c.type in ('total', 'progress') and p_value > 10000 then
    raise exception 'one entry takes at most 10000' using errcode = 'P0001';
  end if;
  ```
  Order of refusals stays: cancelled, not joined (`join the challenge first`), not running, then the limit. So no ranking read, no entry, no baseline write and no `post_event` happen above the limit (the whole function is one transaction anyway).
- **D4 · NaN.** In Postgres `numeric 'NaN'` compares greater than every number, so `p_value > 10000` refuses it with the same message. A test sends `'NaN'::numeric` (as the text `NaN` through the RPC) and expects the refusal. `NULL` is not in scope (a null stays as today).
- **D5 · Check-in types** (`consistency`, `commit`) ignore the value (the `else` branch inserts 1), so the check does not apply to them.
- **D6 · Message text.** `one entry takes at most 10000` matches none of the keys of `errorText` in `apps/web/src/shared/labels.ts` (checked 2026-12-29: `challenge not found`, `was cancelled`, `changed by someone else`, the only-running/upcoming/ended texts, `a started challenge only takes`, `the type cannot change`, `start day cannot be before today`, `needs a name`, `end day cannot be before the start day`, `minimum rate must be`, `cannot be more than the days`, `cannot change the leader's level or days`, `only the group leader`, `expired`, `invite code is invalid`, `reason`, `every exercise`, `nobody trains`, `only the leader`, `before photo`, `last three days`, `check in to the session`, `already checked in`, `target in whole days`, `not running`, `has ended`, `decode`, `encode`). `labels.ts` gets one line, placed after the `cannot be more than the days` line: `if (m.includes('one entry takes at most')) return 'Mỗi lần ghi tối đa 10.000 rep.';`. The new line must come before the keys it could never match anyway; the test `errorText: one entry takes at most 10000 gives Mỗi lần ghi tối đa 10.000 rep.` proves it.
- **D7 · Web.** In `apps/web/src/features/community/challengeState.ts`, next to `targetAboveDays`: `export const MAX_ENTRY = 10000;` and `export function entryLimitError(value: string): string | null` (returns `Mỗi lần ghi tối đa 10.000 rep.` when `Number(value) > MAX_ENTRY`, otherwise `null`; an empty or non-numeric string gives `null`, the existing `!(Number(value) > 0)` keeps the button off). In `Challenges.tsx`, the `Ghi` row (the block under `c.joined && running && (c.type === 'total' || c.type === 'progress')`, the `label.field` with `Số hôm nay` / `Kết quả mới` and the `ActionButton` `Ghi`): compute `const limitError = entryLimitError(value)` in the card; the button gets `disabled` also when `limitError` is set; the line `<p className="err">{limitError}</p>` is rendered as a sibling after the `div.row` (inside a fragment with it), not inside it: the `.row` is a flex row, and the row must not change. The input keeps `min={0}` (no `max`, so the browser does not block typing and the line explains).
- **D8 · Prototype.** Its `Ghi` form takes a number: `data-form="logc"` in the challenge card (the `<form class="inline-form" data-form="logc"` line, input id `lg-${c.id}`), handled in the `else if(kind==='logc')` submit branch. Mirror: the button is disabled and a `<p class="err">` with `Mỗi lần ghi tối đa 10.000 rep.` shows under the form while the typed number is above 10000 (an `input` event on `lg-` inputs toggles them without re-rendering the whole screen, as the target line of change `challenge-polish` does), and the submit branch ignores a number above 10000. Rebuild: `python3 scripts/build_demo.py`, `npm run build -w @calis/chakra-prototype`. The seed `ver` does not change. Parity: the visual run at integration (the screens of the app change in the same FB).
- **D9 · Layout.** The line is an `.err` paragraph (already a rule in `app.css`, `font-size: var(--fs-small)`) outside the flex row, so it wraps. An e2e check types 10001 and measures `document.documentElement.scrollWidth - clientWidth` at 320px: 0. QE opens the screenshot.

## Older clients

An older iPhone build (build 2) has no knowledge of the limit: it sends the number, the database refuses it with `one entry takes at most 10000`, the old mapper matches no key and shows the generic `Có lỗi xảy ra, thử lại sau nhé.`; nothing is saved. An older web tab open before the deploy behaves the same until it is reloaded.

## Invariants

None: one function, one transaction, no second writer.

## Manual checks

- M1: on the iPhone build, an entry above 10.000 shows the generic error (older build) and nothing is saved. Who: the stakeholder. Not run.

## Testing plan

One FB, all lanes. Tests carry the scenario names (`// spec:` header). Mutations (temporary, never committed): per type (`total`, `progress`), (a) remove the check, (b) change `>` to `>=`. Each turns a named test red.
