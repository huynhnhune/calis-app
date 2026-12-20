---
type: "Decision"
title: "iOS app through the Apple Developer Program, web kept"
description: "The stakeholder chose a paid Apple Developer account for an iOS build and keeps the web PWA. Gate 1 answered every question; BR approved 2026-12-20."
status: "stable"
tags: [ios, infrastructure, distribution]
---

# iOS app

**Stakeholder (2026-12-20):** "lên plan build ipa deploy apple account, vẫn giữ bản web". A free Apple ID was ruled out (7-day signing, at most 3 apps, no APNs, no Sign in with Apple). Change `ios-app-testflight`.

**Builds on:** [infrastructure.md](infrastructure.md) (iOS later on the same Supabase; Apple Developer 99 USD/year only when needed), [architecture.md](architecture.md) (rules in Postgres), [web-push.md](web-push.md) (APNs with the same queue), [google-sign-in.md](google-sign-in.md) (Google only).

**Answered by the stakeholder at Gate 1 (2026-12-20):**
- Q1 technology: a native iOS shell around the existing web app (WKWebView/Capacitor) with native Google sign-in and APNs, instead of SwiftUI for now ([infrastructure.md](infrastructure.md) updated).
- Q2 scope: build up to the first TestFlight build; every upload is asked first.
- Q3 distribution: TestFlight external testers through a public link. Consequences: Beta App Review for each new version; a demo Google account in a separate demo group for the reviewer; anyone with the link can install, so membership protects the data; the privacy page (`privacy.html`) names the iOS app.
- Q4 duplicate notifications: a one-line hint in the iOS app to turn off the web app's notifications on that iPhone; no server change.
- Q5 sign-out: on the iOS app, sign-out turns off that iPhone's notifications only; the web keeps today's behaviour.
- Q7 support: iOS 16.4 and later, screens from 375pt.
- Q6 account: individual enrolment (no D-U-N-S); the maintainer is the Account Holder and uploads a new build at least every 90 days, each upload asked first.

**Open risks of external testing:** guideline 4.8 (Sign in with Apple next to Google), 5.1.1(v) (in-app account deletion; today by request within 30 days), 4.2 (a shell around a website), and Google asking the demo account for extra verification during review.

- Q8 review rejection: submit Google-only without in-app deletion; if Beta App Review rejects, move the group to internal TestFlight testers and plan a follow-up change for Sign in with Apple and in-app account deletion.
- Q9 demo group: the current trial sample data as it is, including the members' real first names and the real group name. **Decision with a known privacy cost:** the stakeholder was told that Apple's reviewers will see these names and chose to keep them. Switch to made-up names before any App Store submission.

The stakeholder approved the BR of change `ios-app-testflight` on 2026-12-20 ("Duyệt BR").

**Defaults approved with the BR:** APNs in this change; no in-app account deletion yet; closing the app drops an unsaved workout like a web reload; a notification while the app is open shows a banner and a tap opens the same tab as on the web; an expired TestFlight build means the web app until the next build; same production Supabase project, name "Calis LVT", colour `#1D6A4F`, Vietnamese interface; the public link stays inside the group's chat.
