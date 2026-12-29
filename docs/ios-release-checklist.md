# iOS release checklist: build O11 to TestFlight

Operations checklist for the maintainer. Steps come from `openspec/changes/archive/2026-12-21-ios-app-testflight/design.md` (Operations) and the README "iOS app" section. Names only; no keys or values appear here.

Legend: **[M]** the maintainer does it in a browser or Apple console; **[T]** the team's commands; **[A]** needs the stakeholder's explicit approval before it runs.

## A. Preconditions

- [ ] **O1–O4 (Apple, [M]):** Apple Developer Program enrolled as an individual, with the maintainer as Account Holder; App ID `vn.calislvt.app` with the Push Notifications capability; APNs auth key (`.p8`) created; app record created in App Store Connect with that bundle ID.
- [ ] **O5–O8 ([A]):** APNs migration applied to production; bundle ID added to Authorized Client IDs and redirect URL `calislvt://auth-callback` set in Supabase Auth; Google consent screen set to "In production"; APNs secrets set and `send-push` deployed.
- [ ] **O9 ([M]):** demo Gmail account created on two devices, with a recovery email set.
- [ ] **O10 ([A]):** `seed:demo` run for the demo group. It deletes the demo account's own per-person rows (five tables, scoped to its user id) after the membership guard, then seeds again. It refuses to run if the demo account shares a group with a real member.
- [ ] **Privacy page live** at `https://<web domain>/privacy.html`. Apple opens this URL during review.

## B. Build and upload (O11–O12)

1. [M] Create `apps/web/.env.ios.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for **calis-prod**. The file is git-ignored; never commit it.
2. [T] `npm run sync -w @calis/ios` (builds the iOS web bundle and copies it into the Xcode project).
3. [T] `npm run open -w @calis/ios` (opens Xcode).
4. [M] In Xcode, target **App → Signing & Capabilities**:
   - Team: the maintainer's team.
   - "Automatically manage signing" on.
   - Push Notifications capability listed.
5. [M] Build number: `CURRENT_PROJECT_VERSION` is `1` in the project. The first upload may use `1`; each later upload raises it by one. `MARKETING_VERSION` (`0.5.2`) changes only with a version bump, which needs the stakeholder's approval.
6. [A] Product → Archive → Distribute App → App Store Connect → Upload. Upload leaves the machine, so ask first.

## C. TestFlight setup (O13–O14)

7. [M] App Store Connect → TestFlight → **Test Information**:
   - Beta app description and feedback email.
   - Privacy Policy URL: `https://<web domain>/privacy.html`.
   - Sign-in required: yes, with the demo Gmail account.
   - Review notes: "Tap Đăng nhập bằng Google and choose this account. If Google asks to verify, choose 'Confirm your recovery email' and enter the recovery email."
8. [M] **External Testing**, group `Nhóm Calis`: add the build and choose **Submit for Review**.
9. [M] After approval: enable the **Public Link** with a limit of 20 testers. Post the link only in the group's chat.

Testers cannot join the public link until the group has an approved build.

## D. After upload

- [ ] Set a calendar reminder for 80 days after the upload date. At that point run steps 1–9 again with a new build number (O15). Builds expire after 90 days.
- [ ] Check the build status in TestFlight (Ready to test, Missing compliance, Waiting for review, Expired) and record it in the change notes.

## E. If Beta App Review rejects the build (O16)

- [M] TestFlight → **Internal Testing**: add each member as an App Store Connect user (Users and Access, role "Customer Support"), create an internal group, add the build, and send invitations.
- Then open a follow-up change for Sign in with Apple and in-app account deletion before any App Store submission.

## Notes

- Do not change the production database from this checklist except through the steps marked [A] and approved.
- Each upload, submission and public-link change is an outward action and needs the stakeholder's approval first.
