---
type: "Decision"
title: "iOS app is a Capacitor shell around the web build"
description: "Capacitor 9 bundles the web app's own build; Google sign-in through ASWebAuthenticationSession and PKCE; APNs sent by send-push with a cached provider token; a demo group seeded by a script with the postgres client."
status: "stable"
tags: [ios, architecture, notifications, auth]
---

# iOS shell (SA, 2026-12-20)

Change `ios-app-testflight`. The stakeholder chose a native shell around the web app at Gate 1 ([ios-app.md](ios-app.md), Q1). Details and the contract are in the change's `design.md`.

**Capacitor 9, not a hand-written WKWebView.** Capacitor gives a maintained bridge for APNs registration, taps and foreground banners (`@capacitor/push-notifications`), native key-value storage (`@capacitor/preferences`) and the WebContent-crash reload. A plain WKWebView would need all of that as hand-written Swift with no tests. Capacitor 9 needs iOS 16, below the agreed 16.4. Swift Package Manager only, so no CocoaPods.

**Bundled assets, not a remote URL.** The shell ships `apps/web` built with `VITE_IOS=1`. It opens offline, gives Beta App Review an app and not a website (guideline 4.2), and keeps the bridge away from remote code. Cost: a web change reaches the iOS app only with a new build, so database changes stay backward compatible for the 90 days a build lives.

**Google sign-in through `ASWebAuthenticationSession` and the PKCE flow** (`signInWithOAuth` with `skipBrowserRedirect`, then `exchangeCodeForSession`), with the redirect `calislvt://auth-callback`. It reuses the web OAuth client and consent screen. Rejected: the native Google Sign-In SDK with `signInWithIdToken`, which needs a second OAuth client, a third-party plugin and Supabase's "skip nonce check". Also rejected: SFSafariViewController, which leaves an "Open in app?" prompt and a sheet that does not close by itself.

**Session in native storage.** On iOS, supabase-js keeps its session in `@capacitor/preferences` (UserDefaults), not in WKWebView local storage, which iOS may clear. Session storage still holds the unsaved workout for the "a moment away" case.

**APNs from the existing `send-push` function.** Token-based auth (`.p8` key, ES256 JWT signed with Web Crypto). The JWT is cached in `public.apns_provider_token` for a 30-minute window, because APNs refuses tokens refreshed more often than every 20 minutes. Each device row records its APNs environment (`sandbox` or `production`). Rejected: Firebase Cloud Messaging as a relay, which is a new service and a new account.

**Demo group for Beta App Review:** the trial seed (`apps/web/src/shared/api/local/seed.ts`) runs against the production database through a script that uses the `postgres` npm client (dev dependency of `@calis/db`, run by the maintainer). It is the only new non-Capacitor dependency.
