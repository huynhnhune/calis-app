---
type: "Decision"
title: "Google accounts are never linked by email"
description: "Supabase links identities that share a verified email and has no switch to stop it; the app prevents the case instead, and hands the leader role to Phi Le's Google account with a database function."
status: "stable"
tags: [membership, security, auth, architecture]
---

# Google accounts are never linked by email

Change `google-sign-in` (design in the change's `design.md`). The stakeholder decided on 2026-12-16 that no account is linked by email address ([/decisions/google-sign-in.md](/decisions/google-sign-in.md)).

**Fact:** Supabase Auth links a new OAuth identity to an existing user that has the same email address (its "automatic linking"; an unconfirmed existing user is taken over too). Supabase documents manual linking as something to turn on, not automatic linking as something to turn off; there is no project setting that disables it. A database trigger on `auth.identities` could refuse the link, but then the sign-in fails instead of creating a new account, and Supabase restricts changes to its `auth` schema.

**Decision (SA, 2026-12-16):** prevent the situation, so automatic linking never has a candidate:
1. The Email provider is turned off in every Supabase project. After that, every new account is a Google identity, and two Google accounts never share an email address.
2. Before anyone signs in with Google in a project, a one-time SQL step gives every account without a Google identity a retired, unique address (`retired-<user id>@calis.invalid`) in `auth.users` and `auth.identities`. Their rows, membership and history stay as they are.
3. Phi Le's Google account becomes the leader through `public.bootstrap_group` (no group yet) or `public.hand_over_leader` (a group already exists), run by the project owner in the SQL editor. The previous leader account, if any, stays a member; nothing is merged or moved.

**Alternatives rejected:** accepting Supabase's linking (the stakeholder said no); a trigger that blocks the link (the person cannot sign in at all); deleting the old accounts (fails on rows they authored and would drop history).

**Sessions:** sign-in uses the PKCE flow and keeps the session in the browser's local storage, so a reload or reopen stays signed in. Sign-out ends this device's session only (`scope: 'local'`); its refresh token is revoked. An access token already issued stays valid until it expires (Supabase default one hour); the app forgets it at sign-out, so the app itself never sends it again.

**To verify:** manual check M7 in the change's `design.md` runs the one-time step on the dev project and confirms a same-email Google sign-in creates a new account. If Supabase ever adds a switch for automatic linking, turn it off and keep step 2 as a safety net.
