## Why

The stakeholder (2026-12-29): "có, thêm giới hạn 10.000 rep mỗi lần ghi" (yes, add a limit of 10.000 reps per entry), in answer to whether one `Ghi` in a rep challenge should take at most 10.000. The reason: the breaker (qe-3) saved a 20-digit number, which distorted the group total and the ranking and broke the ranking row. Today `log_challenge` accepts any number (`20261128002600_edit_challenge.sql:209-235`).

## What Changes

- One entry (`Ghi`) in a `total` challenge (`Số hôm nay`) or a `progress` challenge (`Kết quả mới`) takes at most 10.000; exactly 10.000 is allowed.
- The limit is per entry, not per day: several entries on one day still add up in a `total` challenge.
- Form: above 10.000, `Ghi` cannot be tapped and `Mỗi lần ghi tối đa 10.000 rep.` is shown.
- Database: an entry above 10.000 is refused with that text in the app; nothing is saved and no ranking event is posted. The check comes after the existing ones (cancelled, joined, running), so their messages keep priority.
- Check-ins (consistency, commit) and entries already saved do not change.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `challenges`: new requirement "One entry takes at most 10.000".

## Impact

- Database: a new migration redefines `log_challenge` with the limit after its running check; `shared/labels.ts` maps the new message.
- Web: `Challenges.tsx` (the `Ghi` row, line 190-192).
- Prototype: a `[proto]` FB if its `Ghi` row takes a number.
- Knowledge: one line in [/decisions/challenge-polish.md](../../../knowledge/decisions/challenge-polish.md), log line.

## Noted, not in scope

- The database accepts zero and negative values; only the form blocks them today (`Number(value) > 0`).
- The width of a very long number in the ranking row.
- Existing entries above 10.000 (from tests in trial mode or calis-dev) stay as they are.

## Open questions

- The text says `rep`, but a `progress` challenge can measure seconds (the seeded "Treo xà lâu hơn" is a dead hang). Options: (a) keep `Mỗi lần ghi tối đa 10.000 rep.` for both types, as approved; (b) drop the unit on a progress challenge (`Mỗi lần ghi tối đa 10.000.`). Written as (a), the approved reading; the Team Lead decides whether to ask.
