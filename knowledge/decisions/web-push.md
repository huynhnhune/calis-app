---
type: "Decision"
title: "Notifications are Web Push, opt-in from the Profile tab"
description: "VAPID Web Push from a Supabase Edge Function every minute; asked only after a tap; iPhone needs the Home Screen app."
status: "stable"
tags: [notifications, infrastructure]
---

# Web Push

**Decision (2026-11-28):** The web app sends notifications with standard Web Push (VAPID keys), so no paid push service is needed. The browser asks for permission only after the member taps "Bật thông báo" in the Profile tab, never when the app opens, because a refused prompt cannot be asked again.

On iPhone, Web Push works only when the app has been added to the Home Screen (iOS 16.4 or later). When the app runs in Safari, the Profile tab explains how to add it instead of showing the button.

Delivery: database triggers and the 21:00 job only write to `notification_queue`. The `send-push` Edge Function runs every minute (pg_cron + pg_net), claims unsent rows so each one is delivered once even if two runs overlap, sends Vietnamese text, and deletes subscriptions the push service reports as gone (HTTP 404/410). Free-tier limits are far above ten members' needs (see [/decisions/infrastructure.md](infrastructure.md)).

The iOS app uses APNs with the same queue; see [/decisions/ios-shell.md](ios-shell.md).
