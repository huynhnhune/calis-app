## Why

The stakeholder asked (2026-12-20): "lên plan build ipa deploy apple account, vẫn giữ bản web" — plan an iOS build (.ipa) delivered through an Apple Developer account, and keep the web app.

Earlier in the same conversation the stakeholder asked whether an .ipa can be installed without an Apple account. The answer given: only with a free Apple ID, which signs a build for 7 days, allows at most 3 apps per device and gives no push (APNs) and no Sign in with Apple. The stakeholder chose the paid Apple Developer Program as the path for a real iOS build.

This is the "iOS later" step that the approved decisions already plan for:
- `knowledge/decisions/infrastructure.md`: an iOS app later, on the same Supabase project; the Apple Developer account (99 USD/year) "only when needed".
- `knowledge/decisions/architecture.md`: business rules live in Postgres so the iOS app behaves the same as the web app.
- `knowledge/decisions/web-push.md`: "The future iOS app will use APNs with the same queue."

**Decided at Gate 1 (2026-12-20); BR approved by the stakeholder ("Duyệt BR") the same day:**
- Q1 technology: a native iOS shell around the existing web app (WKWebView/Capacitor), with native Google sign-in and APNs. This replaces "SwiftUI" in `infrastructure.md` for now.
- Q2 scope: this change goes up to the first build on TestFlight (design, code, tests). The stakeholder does the Apple account steps; every upload is asked first.
- Q3 distribution: TestFlight external testers through a public link.
- Q4 duplicate notifications: a one-line hint in the iOS app to turn off the web app's notifications on that iPhone; no server change.
- Q5 sign-out: on the iOS app, signing out turns off that iPhone's notifications; the web stays as today.
- Q7 support: iOS 16.4 and later, screens from 375pt wide.
- Q6 account: individual enrolment (no D-U-N-S); the maintainer is the Account Holder and uploads a new build at least every 90 days, each upload asked first.
- Q8 review rejection: submit Google-only without in-app deletion; if Beta App Review rejects the build, move the group to internal TestFlight testers and plan a follow-up change for Sign in with Apple and in-app account deletion.
- Q9 demo group: it holds the current trial sample data as it is, including the members' real first names and the real group name "Calis Lê Văn Tám". The stakeholder heard the privacy risk and chose it (risk R5).

## What Changes

- A new delivery channel: an iOS app for the group, a native shell around the web app, built as an .ipa, signed with the group's Apple Developer account and installed through a public TestFlight link. Anyone with the link can install; membership protects the group's data: a person who is not a member sees only `Vào nhóm`.
- Each new version passes Apple's Beta App Review before external testers get it. The reviewer signs in with a demo Google account that belongs to a separate demo group, never the real group.
- The privacy policy page (`apps/web/public/privacy.html`), whose URL TestFlight external testing asks for, gains the iOS app and its notification token.
- On the iOS app, people sign in with Google, exactly as on the web (`knowledge/decisions/google-sign-in.md`: Google only). The same Google account reaches the same account, membership, role and level on both clients.
- The iOS app meets every requirement of the existing capability specs (except trial mode and the Safari-only Home Screen hint) and shows the same group data as the web app.
- Unsaved workout drafts behave on the iOS app as on the web: kept when the leader leaves the editor or the app for a moment, and asked about before sign-out.
- Notifications reach the iOS app through APNs, from the same `notification_queue` (approved in `web-push.md`). The member opts in on the iOS app (Tôi tab, `Thông báo`, `Bật thông báo`); after a refusal the app points to the iPhone's Settings; while notifications are on, a line says to turn off the web app's notifications on this iPhone. Turning off or signing out on the iOS app stops only that iPhone. Tapping a notification opens the same tab as on the web.
- A TestFlight build expires after 90 days: the maintainer (Account Holder) uploads a new one before then; when a build has expired, members use the web app until the next one.
- The web PWA keeps working as it does today: same address, Google sign-in, screens, Web Push (sign-out on the web still keeps that device's notifications) and trial mode. Only the privacy page text changes.

## Capabilities

### New Capabilities
- `ios-app`: installing the iOS app from a public TestFlight link, Apple's review with a demo group, the privacy page, renewing the build before it expires, signing in and out on it, meeting the existing specs, layout rules on iPhone, keeping unsaved work, and keeping the web app working alongside it.

### Modified Capabilities
- `notifications`: new requirements for opt-in on the iOS app, the duplicate-notification hint, sign-out on iOS, delivery through APNs and tapping a notification on iOS. In the existing `Opt-in subscriptions`, one scenario's GIVEN is narrowed: "Turn notifications off" is about Becky's only device, because a member with another device still gets notifications there. Its other scenarios stay word for word.

## Impact

- New native iOS shell project in the monorepo around the existing web app (the SA chooses WKWebView or Capacitor and where it lives).
- Supabase Auth: Google sign-in must also return to the iOS app (redirect configuration in the Supabase and Google consoles; values stay in the consoles, never in the repo).
- Push: `push_subscriptions` today holds Web Push endpoints only (`endpoint`, `p256dh`, `auth`); `send-push` sends Web Push only. Both grow to cover APNs devices (SA design).
- Data: a separate demo group with its own sample data and one demo Google account, in the same Supabase project.
- Apple: Apple Developer Program membership (99 USD/year, `infrastructure.md`), an App Store Connect app record, signing certificates and profiles, an APNs key, the public TestFlight link, the demo account's sign-in notes for Beta App Review. TestFlight builds expire 90 days after upload.
- Web: `privacy.html` text only. The web app's code, tests and hosting on Cloudflare Pages are otherwise unchanged.

## Out of scope

- Public release on the App Store.
- A test that only invited people can install: with a public link anyone can install, and it is Apple's behaviour.
- Trial mode (the in-browser PGlite sample group) on the iOS app; it stays a web feature.
- Android.
- Any change to a business rule, RPC or RLS policy other than what APNs delivery and the demo group need.
- Any change to the web app's screens, sign-in or Web Push, including web sign-out and notifications.
- Turning off web notifications from the server (Q4 option b, not chosen).
- iPad layout, widgets, Apple Watch, Siri, offline use beyond what the web app has.
- iPhones below iOS 16.4 or narrower than 375pt (they use the web app).
- Free Apple ID side-loading (7-day signing), already ruled out by the stakeholder.
- Retiring the web PWA or the prototype.

## Open risks (from Q3: external testers go through Beta App Review)

- R1. Guideline 4.8 (Login Services): an app that offers a third-party sign-in such as Google may be asked to offer Sign in with Apple as well. The approved rule is Google only (`google-sign-in.md`). Not in this change; Q8 decided the fallback.
- R2. Guideline 5.1.1(v) (account deletion): an app that creates accounts may be asked to let people delete their account inside the app. Today deletion is by request to the leader or by email within 30 days (`privacy.html`), and deleting an account fails on rows it wrote (`google-account-linking.md`). Not in this change; Q8 decided the fallback.
- R3. Guideline 4.2 (minimum functionality): a shell around a website may be judged too thin. Q8 decided the fallback.
- R4. The reviewer signs in with Google from an unfamiliar place; Google may ask the demo account for extra verification and block the review. The sign-in notes in App Store Connect must cover it (SA design).
- R5. The demo group shows Apple's reviewers the members' real first names and the real group name (Q9, the stakeholder's choice). Switch to made-up names before any App Store submission.

## Assumptions to confirm

- A1. The iOS app has the same tabs and features as the web app for both the leader and the members (`architecture.md`: "must behave identically").
- A2. The iOS app uses the same Supabase project as the web app (production data), not a separate one.
- A3. The iOS app's name and colours are the web app's (`apps/web/public/manifest.webmanifest`: "Calis Lê Văn Tám", short name "Calis LVT", theme `#1D6A4F`), and its interface is Vietnamese.
- A4. A member who has notifications on in both the web app and the iOS app receives each notification on both, as the Delivery requirement says today ("to every device of the member"); the Q4 hint covers the same iPhone.
- A5. Members without an iPhone on iOS 16.4 or later keep using the web app.
- A6. APNs push is in this change, since the 21:00 reminder is the main reason to install.
- A7. Account deletion inside the app is not in this change (see R2; Q8 fallback).
- A8. Closing the iOS app while the leader has an unsaved `Bài mới` / `Sửa bài` drops it, as a web reload does.
- A9. A notification that arrives while the iOS app is open is still shown as a banner; tapping a notification opens the same tab as on the web.
- A10. When a TestFlight build has expired, members use the web app until the next build.
- A11. The public TestFlight link is shared only inside the group's own chat, never posted publicly.
(The SA's sixth default, same production project, name, colour and Vietnamese interface, is A2 and A3.)

## Open questions

None. All Gate 1 questions (Q1–Q9) are answered; see Why.
