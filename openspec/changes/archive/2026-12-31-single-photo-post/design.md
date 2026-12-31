## Context

Fast lane, no SA: the TL wrote this note from the code. `PhotoPost` (`GroupScreen.tsx`, used at the Album tab and on Bảng tin) calls `post.mutate(file)` from a button disabled by `post.isPending`. react-query delivers `isPending` to React in a later task, so two clicks dispatched before it can both call `mutate`.

## Decisions

### D1. Guard keyed to the file, in a ref
In `PhotoPost` add `const posting = useRef<File | null>(null);`. The click handler: `if (posting.current === file) return; posting.current = file; post.mutate(file);`. The mutation's `onError` (already there) also sets `posting.current = null`, so a retry after a failure posts. On success nothing resets it: the same `File` object cannot be posted again, and a newly picked photo is a new `File` object, so the next post is allowed.
Why not release in `onSettled`: after a success `onSuccess` clears the file in state, but `PhotoPost` stays mounted (it shows the picker); a ref released at settle could let a tap that lands before that re-render post the same file a third time. Keyed to the file, a third tap before the form disappears is still refused, and after a failure the retry works.
The button keeps `disabled={post.isPending}` and its label `Đang tải lên…`.

### D2. The check
A Vitest test in a new file `apps/web/src/features/community/single-photo-post.test.tsx` that fails on the current code. `userEvent.dblClick` and two awaited `user.click` calls let React and react-query catch up between the clicks, so they can pass on broken code. The test must fire both clicks in one synchronous step: `act(() => { button.click(); button.click(); })` on the DOM element found with `screen.getByRole('button', { name: 'Đăng ảnh' })`, with `uploadPhoto` returning a promise the test resolves later. Then expect `uploadPhoto` called once.

### D3. Prototype
No change: `prototype/index.html` (`if(ui.pending){addPhoto(...);ui.pending=null; ...}` in the photo form handler) posts and clears the pending photo in one synchronous step, so a second tap does nothing.

## Invariants

None listed: the guard is one writer of one action and the scenarios cover it.

## Manual checks

None needed for the guard; a real fast double tap on a phone is a nice-to-have at integration.
