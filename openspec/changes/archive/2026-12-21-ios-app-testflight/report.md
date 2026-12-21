# Report: ios-app-testflight
Date: 2026-12-21 · Branch: change/ios-app-testflight · Result: partly done (code and tests done and merged into the change branch; Apple, Supabase and Google steps, manual checks M2–M14 and the TestFlight build are still open and stakeholder-gated)

## What users will see change
- Web: nothing, except the privacy page, which now names the iOS app and its notification token. A CI guard fails the build if Capacitor code reaches the web bundle.
- iOS app (not yet built for release): sign-in with Google through the system sign-in sheet, the same group data and rules, Thông báo settings with the native permission, a hint to turn off the web notifications to avoid duplicates, sign-out that stops that iPhone's notifications, notification taps that open the right tab, and an unsaved Giao bài workout that survives a WebView reload (but not closing the app).
- For Apple's review: a script that builds a separate demo group for a review-only Google account.

## BR (PO): scenarios
Scenarios are in `specs/ios-app/spec.md` (28) and `specs/notifications/spec.md` (changes to one requirement and new requirements). Automated tests carry the scenario name; the rest are manual checks.

| Scenario group | Test (file) | Result |
|---|---|---|
| Sign in on the iOS app (7), same group data and rules (4 of 5), stranger with the link, no Giao bài tab, leader | `apps/web/src/app/ios.test.tsx`, `apps/web/src/shared/api/iosSignIn.test.ts`, `signOut.test.tsx`, `app.test.tsx` | pass |
| Demo group (2), hidden body metrics | `supabase/tests/ios-app.test.ts` | pass |
| Trial mode unchanged on the web | `apps/web/e2e/app-shell.spec.ts` | pass at FB-5 QE; the full e2e run times out on this Mac, as on `main` |
| Privacy page | `apps/web/src/shared/privacy.test.ts` | pass |
| Unsaved workout on the iOS app (3) | `assign.test.tsx`, `keptWork.test.ts` | pass |
| Notifications: opt-in on iOS (6), hint (3), sign-out (4) | `notifications.test.tsx`, `signOut.test.tsx`, `iosPush.test.ts`, `supabase/tests/apns-devices.test.ts` | pass |
| Notifications: delivery to iOS (4) | `supabase/tests/apns.test.ts`, `send-push.test.ts`, `apns-devices.test.ts` | pass |
| Tapping a notification (5) | `apps/web/src/shared/ios/notificationTap.test.ts` | pass |
| Install from TestFlight link, seven days, reviewer sign-in, build before day 90, expired build, smallest iPhone, banner while open, sign-out keeps web signed in, day completed on iOS shows on web | manual M3, M5–M7, M10–M14 | pending |

Spec review (SA): see `spec-review.md`. The stakeholder answered Q1–Q9 at Gate 1 (2026-12-20).

## EA (SA): main decisions
- A Capacitor 9 shell that bundles the web build; not a hand-written WKWebView and not a site loaded from a URL.
- iOS code is a build-time module (`iosBridge.ts`) aliased to an inert one on the web, the same pattern as trial mode.
- Google sign-in by `ASWebAuthenticationSession` and the PKCE flow with the existing Google client.
- Session and the APNs token live in native storage; APNs devices share `push_subscriptions` (`kind`, `apns_environment`); `send-push` sends APNs with a JWT cached in `apns_provider_token`.
- A demo group made by running the trial seed against the database through a maintainer script.
- Full text in `design.md` and `knowledge/decisions/ios-shell.md`.

## FB (TL): work split
| FB | Dev | QE | Fix rounds | Merge | Model |
|---|---|---|---|---|---|
| FB-1 foundation (deps, Capacitor project, bridge, CI guard) | dev-1 | qe-2 | 1 extra test commit (typing) | 5ea8ca6 | Haiku (dev, QE) |
| FB-2 APNs devices in the database | dev-1 | qe-1 | 0 | 41e2031 | Haiku |
| FB-3 APNs delivery in send-push | dev-2 | qe-1 | 1 (test history rewritten after QE) | ad6c47e | Haiku |
| FB-4 native glue, icons, privacy page | dev-3 | qe-2 | 1 (card path fix) | c801bc9 | Haiku |
| FB-5 demo group and trial guard | dev-1 | qe-1 | 1 (design amendment f26b3b0; branch rebuilt) | 3d94de6 | Haiku |
| FB-6 sign-in, sign-out, taps, launch | dev-2 | qe-2 | 1 extra test commit | 3248a84 | Haiku |
| FB-7 notification settings on iOS | dev-3 | qe-2 | 1 extra test commit | a002ad6 | Haiku |
| FB-8 unsaved workout across a WebView reload | dev-1 | qe-2 | 0 | 9e4a8c4 | Haiku |

Waves: w0 FB-1; w1 FB-2, FB-3, FB-4; w2 FB-5, FB-6, FB-7; w3 FB-8. No `[proto]` FB was cut: no web or trial-data change was in scope, and `design.md` says the same.

## Tests (QE)
- Integration, qe-1 functional, quiet machine: database 113/113, web 183/183, domain 22/22, knowledge 0 problems, OpenSpec 12/12, type check green.
- Under load (about 40), database and web files timed out; each failing file passed alone and on the quiet machine. Web profile "a daily trainer sees their streak" failed once and passed on rerun (load-sensitive; hardening recommended, not done). `assign.test.tsx` "Looking at a day" also failed once under a full run and passed alone.
- qe-2 experience: `visual-parity` fails with a timeout, identically on `main` (29d3c6a): pre-existing and environmental, not caused by this change. The sign-in screen and the iOS branch cannot be checked in a browser; only the M-checks cover them. The FB-8 web path was checked in trial mode at 360px and 768px by qe-2 with a private Playwright script (note kept across the tab switch, dropped on reload, nothing written to `sessionStorage` on the web, no console errors).

## Review and merge (TL)
- FB-1 left the `icons` and `seed:demo` scripts pointing at files that later FBs create (FB-4, FB-5); kept deliberately.
- FB-4 card: the privacy test read the file through `fileURLToPath(new URL(…, import.meta.url))`, which fails under jsdom; the card and `design.md` now use `resolve(process.cwd(), 'public/privacy.html')` (adcb985).
- FB-5: the seed cannot run twice for the same demo account (primary keys on `day_entries` and `skill_progress`); the SA amended `design.md` and the card (f26b3b0, f5d4d11): five scoped deletes after the membership guard, and `Tx` carries `fields`.
- FB-8: header wording in `assign.test.tsx` fixed in the merge commit to the spec's requirement name.
- Exceptions to red-first and to the cards, accepted:
  - FB-3: "Web and iOS devices both receive" and "Web hint leaves the web device on" already hold (the old per-subscription loop passes them); they are regression guards. The test commit c8993ed also carries a signature-only stub of `apns.ts`, replaced by the feat commit.
  - FB-6: 13 tests pass at the test commit (the card marked none as already holding); only six are red-first.
  - FB-5: `seed-demo.ts` keeps two `console` lines (the required output).
- Card and design contradictions found:
  - FB-6: the card says the tap listener in `main.tsx` is added before React renders, but its own snippet puts it after `createRoot(…).render(…)`. The code follows the snippet. It should still work, because the push plugin retains a cold-start tap until a listener exists; M7 proves it. Open question for the SA: amend `design.md` Decision 9 and the snippet.
  - FB-7: the card says `ProfileScreen` reads the iOS bridge "via `useSignOut`"; at the card's base `useSignOut` did not (FB-6 added it later). Not fixed in code; the mock defaults cover both. The same sentence is in `design.md` Part 4.
  - FB-7: the card's Reach said the web row shows its states in trial mode; in a browser the row needs `VITE_VAPID_PUBLIC_KEY` plus a stub and trial mode shows "Không hỗ trợ". The iOS branch is not reachable in a browser; M7 and M8 are the proof.
- The trial-mode browser check for FB-6 (Tôi → Đăng xuất) was not run; M3 covers the iOS side. The web check is still open.

## Open / risks
- Manual checks: M1 PASS (2026-12-21, calis-dev: `403 MissingProviderToken` over HTTP/2). M2–M14 pending.
- Stakeholder-gated steps, none done: O1–O4 Apple; O5–O8 migration, redirect URL, Google consent screen, APNs secrets and `send-push` deploy; O9–O10 demo account and `seed:demo`; O11–O14 build, upload, TestFlight review; O15 day-80 reminder; O16 internal testing if Beta App Review rejects. **O10 warning:** the reset runs against the database it is pointed at and first deletes the demo account's per-person rows in five tables (scoped to its user id), after a guard that refuses an account sharing a group with a non-demo member. README "iOS app" says so.
- Risks from `design.md`: R1 APNs from the Edge Runtime (M1 passed; M2 pending); R2 Beta App Review may reject (Q8: O16); R3 Google may challenge the demo account; R4 the shell runs old web code for up to 90 days, so migrations must keep the RPCs and columns that build uses; R5 session storage may not survive a WebContent crash (M4; fallback in Decision 6); R8 real first names reach Apple's reviewers (Q9, the stakeholder's choice).
- Pre-existing, found at integration and not caused by this change: visual-parity timeouts; tap targets under 44px (Lịch week, Giao bài day chips, Nhóm reactions); the member-picker label truncates at 360px ("Phi Le (tr…"). A follow-up change would need its own BR.
- Optional `iPad` orientation keys in `Info.plist` stay (inert; `TARGETED_DEVICE_FAMILY = 1`).
- Apple's reviewers will see the real group name and first names (Q9).

## Decisions for you
- Merge `change/ios-app-testflight` into `main`? Push? Version bump or tag (the shell uses `MARKETING_VERSION 0.5.2`)?
- When to start the Apple steps (O1–O4), and whether to run `seed:demo` against production (O10).
- Ask the SA to settle the `main.tsx` listener order (open question above).
