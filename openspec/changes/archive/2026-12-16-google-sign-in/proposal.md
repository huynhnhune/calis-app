## Why

The stakeholder (Phi Le, 2026-12-16): "Change the sign-in of the Calis Lê Văn Tám app from email code (OTP) to Google sign-in." Today the web app signs people in with a one-time code sent by email, but "nothing sends email yet (no Resend), so email sign-in cannot work." Nobody can get into the real app. The invite-code flow stays: "After Google sign-in the member enters the code, as before."

Decided by the stakeholder: Google sign-in through Supabase Auth (provider `google`). Email, OTP and password are not part of this change. See [`knowledge/decisions/google-sign-in.md`](../../../knowledge/decisions/google-sign-in.md).

## What Changes

- The sign-in screen offers one way in: the button `Đăng nhập bằng Google` (label proposed by the PO for approval, in line with the Vietnamese interface rule). The email field, `Gửi mã đăng nhập`, the 6-digit code field and email-code verification are removed. **BREAKING** for anyone who expected email sign-in (no one can use it today).
- A first-time Google sign-in creates the account; the person then sees only the invite-code entry (`Vào nhóm`: `Mã mời`, `Tên hiển thị`) until a valid code makes them a member at level `base`, as before.
- A returning member who signs in with Google goes straight to the app (Lịch), with no code entry.
- A signed-in person without membership sees nothing of the group: no tabs, no screens, no group data.
- Invalid and expired codes keep their Vietnamese messages.
- A member can sign out from the Tôi tab, and a non-member from the code entry `Vào nhóm`; both land on the sign-in screen. Signing out with an unsaved `Bài mới` / `Sửa bài` asks first.
- Phi Le's Google account becomes the group's leader in a one-time step after his first Google sign-in.
- Invite code rules (seven days, a new code invalidates the old, the database validates and adds at `base`) are unchanged.

## Capabilities

### New Capabilities
- none

### Modified Capabilities
- `membership`: adds Google sign-in, access only for members, sign-out (Tôi tab, code entry), sign-out with unsaved work, and the leader's Google account; restates "Joining with a code" for people signed in with Google and adds its unhappy paths (invalid code, replaced code, signed out).

## Impact

- Web client: the sign-in screen, the sign-in / verify calls of the Supabase API adapter, the onboarding tests (the test "sends a sign-in code to the email" goes away), sign-out on the Tôi tab and on `Vào nhóm`, the unsaved-work question of the Giao bài editor reused on sign-out.
- Supabase Auth: the Google provider must be turned on in each Supabase project (dev, prod) with a Google OAuth client and redirect URLs. This is set up outside the repo; no client ID, secret or `.env` value is written into the repo or the specs.
- Database: no change expected to `join_group` or the invite rules; the SA confirms. A one-time step makes Phi Le's Google account the leader of the existing group (the SA decides how; Supabase links identities that share an email by default, which the stakeholder does not want).
- Trial mode: unchanged; it has no accounts and keeps the member picker.
- Prototype: has no sign-in screen; the Tôi tab gains sign-out, so the SA/TL decide the `[proto]` card.
- Knowledge: `knowledge/decisions/member-invite.md` now says Google sign-in; new `knowledge/decisions/google-sign-in.md`; `knowledge/decisions/infrastructure.md` still names Resend SMTP for email, which this change no longer needs for sign-in (left for the TL at close).

## Out of scope

- Email sign-in in any form: magic link, email OTP, password.
- Other providers (Apple, Facebook, phone/SMS).
- Setting up Resend or any email sending.
- Changing the invite code rules: length, seven-day validity, reuse within the seven days, one active code per group, joining at `base`.
- Pre-filling `Tên hiển thị` or the avatar from the Google profile.
- Linking or merging accounts by email, or moving a member to another Google account.
- Single-use invite codes.
- A second way to sign in for people without a Google account.
- Removing a member from the group, or deleting an account.
- The iOS app.
- Trial mode sign-in.
- Google client IDs, secrets, redirect URL values and Supabase dashboard settings.

## Decided by the stakeholder (2026-12-16)

The six open questions of the first BR were answered by Phi Le with the recommended option each:

1. **Leader's account:** Phi Le signs in with Google once, and that Google account is made the leader of the existing group in a one-time step, like the first leader today. No account is linked by email address.
2. **Sign-out place:** the Tôi tab.
3. **Sign-out on the code entry:** the `Vào nhóm` screen also has sign-out, for someone who picked the wrong Google account.
4. **Unsaved work on sign-out:** signing out with an unsaved `Bài mới` / `Sửa bài` asks first with the existing confirm dialog; keeping the work cancels the sign-out.
5. **Invite codes:** stay reusable by anyone for seven days until the leader creates a new one, as today. No single-use codes in this change.
6. **No Google account:** everyone uses Google and creates an account if needed. No second way to sign in in this change.

## Open questions

- none
