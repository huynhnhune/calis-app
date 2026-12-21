## 1. FB-1 · dev-1 · [ui] Foundation: dependencies, Capacitor project, iOS bridge, CI guard (wave 0)
- [x] 1.1 Tests written and seen failing
- [x] 1.2 Implementation green
- [x] 1.3 QE passed (qe-2)
- [x] 1.4 Merged by TL

## 2. FB-2 · dev-1 · [db] APNs devices in the database (wave 1)
- [x] 2.1 Tests written and seen failing
- [x] 2.2 Implementation green
- [x] 2.3 QE passed (qe-1)
- [x] 2.4 Merged by TL

## 3. FB-3 · dev-2 · [db] APNs delivery in send-push (wave 1)
- [x] 3.1 Tests written and seen failing
- [x] 3.2 Implementation green
- [x] 3.3 QE passed (qe-1)
- [x] 3.4 Merged by TL

## 4. FB-4 · dev-3 · [ios] Native glue, icons, privacy page (wave 1)
- [x] 4.1 Tests written and seen failing
- [x] 4.2 Implementation green
- [x] 4.3 QE passed (qe-2)
- [x] 4.4 Merged by TL

## 5. FB-5 · dev-1 · [db] Demo group for Apple's review, and the trial guard (wave 2)
- [ ] 5.1 Tests written and seen failing
- [ ] 5.2 Implementation green
- [ ] 5.3 QE passed (qe-1)
- [ ] 5.4 Merged by TL

## 6. FB-6 · dev-2 · [ui] Sign-in, sign-out, notification taps and launch on iOS (wave 2)
- [ ] 6.1 Tests written and seen failing
- [ ] 6.2 Implementation green
- [ ] 6.3 QE passed (qe-2)
- [ ] 6.4 Merged by TL

## 7. FB-7 · dev-3 · [ui] Notification settings on iOS (wave 2)
- [ ] 7.1 Tests written and seen failing
- [ ] 7.2 Implementation green
- [ ] 7.3 QE passed (qe-2)
- [ ] 7.4 Merged by TL

## 8. FB-8 · dev-1 · [ui] Unsaved workout across a WebView reload (wave 3)
- [ ] 8.1 Tests written and seen failing
- [ ] 8.2 Implementation green
- [ ] 8.3 QE passed (qe-2)
- [ ] 8.4 Merged by TL

## 9. Stakeholder-gated steps (not dev work; each needs the stakeholder's go-ahead, nothing is deployed by the team)
- [x] 9.1 M1 PASS 2026-12-21 on calis-dev (403 MissingProviderToken over HTTP/2; probe deleted): HTTP/2 probe from a hand-made Edge Function on the dev Supabase project (design.md, Manual checks M1). If it fails, Decision 8 fallback 1 first.
- [ ] 9.2 O1–O4 Apple Developer enrolment, App ID, APNs key, App Store Connect app (maintainer)
- [ ] 9.3 M2 (still pending) after O3 and O8: the JWT is accepted by APNs
- [ ] 9.4 O5–O8 apply the migration, add the redirect URL, publish the Google consent screen, set the APNS secrets and deploy `send-push` (each asked first)
- [ ] 9.5 O9–O10 demo Gmail account and `npm run seed:demo -w @calis/db` against production
- [ ] 9.6 M3–M9 on a simulator and a real iPhone with a Debug build against the dev project
- [ ] 9.7 O11–O14 build, upload and TestFlight external review (asked first); M10–M13 after approval
- [ ] 9.8 O15 calendar reminder at day 80; M14

## 10. Close
- [ ] 10.1 Integration test passed (qe-1 functional, qe-2 experience)
- [ ] 10.2 Overview, log and UI spec updated
- [ ] 10.3 Report written and change archived
