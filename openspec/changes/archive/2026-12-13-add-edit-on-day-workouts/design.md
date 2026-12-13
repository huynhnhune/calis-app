## Context

The day card in `AssignScreen.tsx` lists the day's workouts as `.asg-item` rows: the target's name and tags, the exercises, and on today and earlier days the `x/y xong` pill and the `Kết quả` fold. The ✓ cell already opens a level's workout for editing with `request(draftFor(target, day, { editing }))`. That call asks before dropping unsaved work, and it only scrolls when the workout is already open. Until 2026-12-10, `Sửa` on each row made the same call (see the git history of `AssignScreen.tsx`). The `+ Giao bài cho…` select is hidden while the editor is open, because `Giao cho` in the editor takes its place.

## Goals / Non-Goals

**Goals:**
- One `Sửa` on every workout of the day, opening it exactly as its ✓ cell does.

**Non-Goals:**
- No `Xóa` on the day card.
- No change to the editor, to saving, or to notifications.
- No "being edited" marker on the row that is open.
- No warning when today's workout is edited after some members have finished it. The ✓ cell already allows that today.

## Decisions

- **`Sửa` makes the ✓ cell's call.** It uses `request` with the row's own workout, so asking first, scrolling and `Sửa bài` come with it. Alternative: an inline editor inside the card. Rejected, because two editors would each need the rules for unsaved work.
- **`Sửa` stays while the editor is open.** A leader writing one workout who notices a mistake in another can open it straight away, and the question about unsaved work protects what was being written. Alternative: hide it like the select. Rejected, because nothing in the editor opens a different workout of the day by name. The select hides only because `Giao cho` does its job.
- **No `Xóa` on the card.** Deleting from the card took one tap and repeated the editor's `Xóa bài`. Going through `Sửa`, the leader sees what is about to be deleted. The cost is one more tap for a workout assigned by mistake. Alternative: bring back both buttons, as before 2026-12-10. Rejected.
- **Where it sits.** `Sửa` is a `btn sm` at the right end of the name line, with a 44px tap target and the label `Sửa bài của <target>`, which tests and e2e use. It sits in the same place every day. On today and earlier days the `x/y xong` pill moves onto the name line, just before `Sửa`. Otherwise it stands in a column of its own beside the name and exercises, and `Sửa` is left short of the card's right edge. The exercises then use the whole width. Alternative: the end of the row, where it used to be. Rejected, because on today and earlier days it then falls below the pill and the `Kết quả` fold and moves from day to day.
- **A separate change from `document-assigning-behaviour`.** That change documents existing behaviour and changes no code. This one changes behaviour. It modifies a requirement that change adds, so `openspec validate --strict` passes, but `openspec archive` refuses this change until that one is archived. Alternative: fold this change into that one. Rejected, because it would mix a reviewed description of what exists with something new.

## Risks / Trade-offs

- [`docs/ui-spec.md` says nothing on the card appears or disappears with what is assigned] → `Sửa` belongs to a workout row, which already appears with its workout. The card's own control, the select, stays fixed. Reword the rule so it says this.
- [The prototype and the Chakra build drift apart on the day card] → Change the prototype in the same task, rebuild the demo and Chakra builds, and rerun visual parity. The prototype still has `.asg-item>.btn{margin-left:auto}` from the old button. Reuse or replace it so that `Sửa` sits on the name line.
- [The long name line of a level workout (`Nhóm Trung cấp · Becky, Ngọc, Phát, Đông`) wraps under `Sửa`] → The name and tags take the space that is left and wrap. `Sửa` keeps its width. The layout e2e `Narrow phone: Giao bài, kế hoạch` (360px) already checks today's day card: tap targets of at least 44px and no overflow.
