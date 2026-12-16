---
type: "Decision"
title: "Sign in with Google"
description: "Google through Supabase Auth replaces the emailed one-time code; the invite code still decides membership."
status: "stable"
tags: [membership, security, auth]
---

# Google sign-in

**Decision (2026-12-16, Phi Le):** People sign in with Google through Supabase Auth (provider `google`). Email, emailed one-time codes (OTP) and passwords are not offered. After a Google sign-in a person who is not yet a member enters the leader's invite code, as before ([/decisions/member-invite.md](/decisions/member-invite.md)); a returning member goes straight in.

**Why:** Sign-in used an emailed one-time code, but nothing sends email yet (no Resend), so nobody could sign in to the real app.

**What it does not change:** the invite code rules, roles and levels, trial mode (no accounts). Google client IDs, secrets and redirect URLs live in the Supabase and Google consoles, never in the repo.

**Answered by Phi Le (2026-12-16), recommended option each:**
- Phi Le signs in with Google once; that Google account is made the leader of the existing group in a one-time step. No account is linked by email address.
- Sign-out is on the Tôi tab, and also on the code entry `Vào nhóm` for a wrong Google account.
- Signing out with an unsaved `Bài mới` / `Sửa bài` asks first with the existing confirm dialog.
- Invite codes stay reusable for seven days, as in [/decisions/member-invite.md](/decisions/member-invite.md); no single-use codes.
- Everyone uses Google and creates an account if needed; no second way to sign in.

The stakeholder approved the BR of change `google-sign-in` on 2026-12-16.
