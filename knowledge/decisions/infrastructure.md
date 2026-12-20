---
type: "Decision"
title: "Supabase Free + Cloudflare Pages"
description: "Zero monthly cost, known ceilings, upgrade path."
status: "stable"
tags: [infrastructure, cost]
---

# Infrastructure

**Decision (2026-11-26):** Supabase Free (Postgres, Auth, Storage, Realtime, Edge Functions, pg_cron) and Cloudflare Pages for the PWA. Email via Resend SMTP (no longer needed for sign-in since `google-sign-in`, 2026-12-16; sign-in is Google only). Web Push with VAPID.

**Why:** 0 VND per month for ten people, standard Postgres (portable), unlimited static bandwidth.

**Ceilings to watch:** 500 MB database, 1 GB storage, 5 GB egress, project pauses after 7 idle days. Mitigations: daily keep-alive ping, weekly `pg_dump` backup via GitHub Actions, photos compressed to about 200 KB, move photos to Cloudflare R2 when storage nears 1 GB.

**iOS:** SwiftUI later, sharing the same Supabase project; Apple Developer account (99 USD/year) only when needed. Updated 2026-12-20 (stakeholder, change `ios-app-testflight`): the first iOS app is a native shell around the web app (WKWebView/Capacitor), distributed through TestFlight; SwiftUI only if the App Store needs it ([ios-app.md](ios-app.md), approved 2026-12-20).
