# Spec review: play-store-twa

Reviewer: SA (app-sa), 2026-12-21. Read: `proposal.md`, `specs/android-app/spec.md`, `knowledge/decisions/android-app.md`, `apps/web/public/{manifest.webmanifest,icon.svg,privacy.html,sw.js}`, `apps/web/index.html`, `apps/web/src/app/main.tsx`, `apps/web/src/shared/push.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `knowledge/decisions/infrastructure.md`, and on branch `change/ios-app-testflight`: `apps/ios/capacitor.config.ts`, `apps/web/src/shared/ios/iosBridge.ts`, `apps/web/src/shared/privacy.test.ts`, the `privacy.html` diff, `knowledge/decisions/ios-app.md`.

Verdict: **fix-first** (needs revision). 13 requirements, 22 scenarios. One requirement rests on a wrong premise (item 1); the rest are wording, missing observables, and missing unhappy paths.

## Answers to the brief's checks

**Manifest vs. the real manifest.** Confirmed. Today `manifest.webmanifest` has one icon, `/icon.svg`, `sizes: "any"`, `purpose: "any maskable"`. `icon.svg` is `<rect width="512" height="512" rx="112" fill="#1D6A4F"/>`, so its corners are transparent and a mask shows them. The BR is right to list the SVG for `any` only, but that is a **change**, not an addition (item 2). A maskable PNG needs these things:
- a square of at least 512x512, fully opaque, filled edge to edge with `#1D6A4F` (no `rx`)
- the artwork inside the safe zone, a centred circle with a radius of 40% of the width (204.8 px at 512)
- its own icon entry, `purpose: "maskable"` only

The current artwork, with its stroke caps, reaches about 192 px from the centre (the bottom corners of the posts at x 122, y 394). That fits, but with almost no margin. Scaling the artwork to about 80% gives a safe margin.

**Manual scenarios are honest?** Partly. Some scenarios say "checked by hand" and others only inherit it from the requirement text (item 4). None claims to be automated when it is not. One manual scenario could be automated (item 5).

**Conflict with `change/ios-app-testflight`.**
- `privacy.html`: the iOS branch is archived but **not merged into `main`** (43 commits ahead). This branch started from `main`, so it lacks the iOS sentence and the iOS test `apps/web/src/shared/privacy.test.ts`, which asserts the iOS text. If both edit the same paragraph, the second merge has a text conflict and must keep the iOS assertions. The stakeholder decides the merge order, because merging into `main` needs his consent. Ask Q1.
- Package name `vn.calislvt.app`: there is **no technical conflict**. Android `applicationId` and the iOS bundle ID live in separate namespaces (Play and Apple), and using the same string is common. It cannot change after the first upload, so the stakeholder confirms it (Q5). No reverse-DNS domain needs to be owned.

**Google sign-in and Web Push in a TWA.** The BR's assumption is plausible, and it stays a manual check:
- **Sign-in.** A TWA is Chrome, not a WebView. Google blocks OAuth only in embedded WebViews (`disallowed_useragent`). `signInWithOAuth` in `supabaseApi.ts` sends the app to `*.supabase.co`, then to `accounts.google.com`, then back to `location.origin + location.pathname`. The PKCE verifier and `sessionStorage` live in Chrome's storage for the origin, which the TWA shares. While the app is on Google's and Supabase's pages, the TWA shows a Custom Tab bar with their address. That is expected, so the scenario must allow it (item 6).
- **The real risk is the fallback.** On a phone with Chrome disabled or missing, a TWA falls back to a Custom Tab in another browser, or to a WebView if the build chooses that. In a WebView, Google sign-in fails (item 7, Q6).
- **Push.** The TWA shares Chrome's service worker and its push subscription for the origin. "Notification delegation" in android-browser-helper shows the site's notifications under the Android app. On Android 13+, `POST_NOTIFICATIONS` is asked when the page calls `Notification.requestPermission()`, which `push.ts:28` does only from `Bật thông báo`. A member already subscribed in Chrome sees `Bật` in the TWA and gets one notification, not two.
- **What the stakeholder tests on one Android phone (Android 13+, Chrome up to date) before inviting anyone:**
  - (a) Fresh install, then `Đăng nhập bằng Google`, then back in the app with no address bar on Lịch.
  - (b) Sign out, then sign in with another account (the account picker appears).
  - (c) Switch away during the Google page, come back, and finish.
  - (d) `Bật thông báo`: Android asks once, and `Thông báo` shows `Bật`.
  - (e) Have someone poke him with the app closed: one notification arrives, and a tap opens the app.
  - (f) Have Chrome's PWA and the Android app both installed: count the notifications.
  - (g) Open the app in airplane mode: note what shows.

**Money or new services.**
- Play Console registration is a one-time 25 USD, already Q4.
- A custom domain costs a yearly fee. Q2 offers it as an option, so it must say so.
- No other paid service is needed: no Firebase, no new hosting, and asset links are free.
- Building needs new local tooling: Bubblewrap CLI, a JDK and the Android SDK. They are free, but they are a new dependency of several GB. They need an architecture decision in `knowledge/decisions/` at EA time (note N1).

## Findings

1. **fix-first · Requirement "No placeholder fingerprint in an upload" (wrong premise).**
   - Evidence: the asset links fingerprint lives in the **site's** `/.well-known/assetlinks.json`, not in the Android bundle. A TWA bundle carries only the site origin in `asset_statements`. With Play App Signing, the app-signing SHA-256 appears in Play Console only after the app enrols, at the first upload.
   - So the first upload **must** happen while the site still has the placeholder. The rule "no Android build is uploaded while it is there" cannot be met.
   - Fix: say that **no tester is invited, and the change is not called done, until the deployed asset links file holds the Play app-signing fingerprint.** The guide gives this order:
     1. Create the upload key.
     2. Build.
     3. Make the first upload to internal testing.
     4. Copy the app-signing SHA-256 from Play Console (Setup → App signing).
     5. Fill it in.
     6. Deploy the site (asked first).
     7. Verify on a phone.
     8. Then invite the testers.
   - Also say whether the placeholder check fails `npm run check`, which would block the change branch until Play Console exists. Recommend: a separate command that fails on the placeholder, run before inviting testers and before deploying, and not part of `npm run check`.
   - Also allow the upload-key fingerprint as a second entry, for sideloaded test builds.

2. **fix-first · Requirement "Install manifest with PNG icons" and "Maskable icon".**
   - Evidence: `manifest.webmanifest` lists `/icon.svg` with `purpose: "any maskable"`.
   - Fix: say the SVG's purpose **changes** from `any maskable` to `any`. Add a scenario named for it, for example `SVG icon is no longer maskable`.
   - In `Manifest lists PNG icons 192 and 512`, add the observable values the requirement names: `theme_color` `#1D6A4F` and `background_color` `#EDF0EB`.

3. **fix-first · Scenarios "Asset links file is served as JSON" and "Fingerprints have the SHA-256 form".**
   - Fix: name what is observable, and name it at both levels.
     - Built site: the file exists in `apps/web/dist/.well-known/`. A preview of the built site answers 200 with `Content-Type: application/json` and no redirect. Android's verifier rejects redirects and HTML, and Cloudflare Pages otherwise falls back to `index.html`.
     - Production: the same check against the live domain. This is manual and after deploy.
   - Say which key each fingerprint belongs to: the Play app-signing key (required) and the upload key (optional).

4. **fix-first · Manual marking is inconsistent.**
   - These scenarios lack the "this is checked by hand" line that the others carry:
     - `Member installs the web app from Chrome`
     - `Tester opens the Android app without an address bar`
     - `Same group data as the web app`
     - `Member signs in with Google in the Android app`
     - `Non-member in the Android app sees only the code entry`
     - `Member turns on notifications in the Android app`
     - `No permission prompt when the Android app opens`
     - `Maintainer builds and uploads from the guide`
   - Fix: add the line to each, so the QE counts them as manual by design (M1..Mn).

5. **fix-first (optional) · Scenario "Maskable icon survives a round mask".**
   - This can be automated. Read the PNG and check two things:
     - all four corner pixels are opaque `#1D6A4F`
     - every pixel outside the centred circle of radius 40% of the width is the background colour
   - Recommend an automated check plus the visual check. If the PO keeps it manual, the current wording is fine.

6. **fix-first · Scenario "Member signs in with Google in the Android app".**
   - Evidence: in a TWA, off-origin pages (Supabase, Google) show a Custom Tab bar with their address.
   - Fix the THEN: during sign-in, the Google page may show a top bar with its address. Afterwards the app shows Lịch signed in as Leo, full screen, with no address bar, and no separate Chrome tab is left open.

7. **fix-first · Missing unhappy paths that follow from the approved goal.** Add these scenarios, all manual:
   - **Asset links do not match** (placeholder, wrong key or not deployed). The Android app still opens the web app but shows a bar with the site's address. This is the visible symptom the guide tells the maintainer to look for.
   - **Notification tap opens the Android app.** `sw.js` `notificationclick` opens `data.url`. With delegation, the tap opens the Android app on that screen, as on the web (`notifications` spec).
   - **Both installs on one phone.** A member who has both the Chrome-installed web app and the Android app gets one notification per event. This follows from the existing rule "only one of them receives the poke" (`openspec/specs/notifications/spec.md:75` area). Propose a default that the guide tells members to keep one of the two.
   - **Phone without usable Chrome.** See Q6 for the default.
   - **No network.** Today the web app has no offline page: `sw.js` has no `fetch` handler, so Chrome shows its own offline screen. Propose the default "as in Chrome today", to be confirmed in one line (A3).

8. **fix-first · Requirement "Maintainer guide for Google Play" is missing steps that Play Console requires.**
   - Add to the guide:
     - developer account identity verification, and the check that the owner has an Android phone, which Play Console asks new personal accounts for
     - App content: privacy policy URL, Data safety form, content rating, target audience, and the Health apps declaration. The Data safety form must cover name, email, photo, body metrics such as weight and waist, uploaded photos and push subscription. Body metrics count as "Health and fitness" data.
     - the target API level Play currently requires
     - the step order from item 1
   - Add one line telling the stakeholder that Play's "12 testers for 14 days" rule applies only to **production** access for new personal accounts, which is out of scope. It is not about the group's 12 members, and internal testing allows up to 100.

9. **fix-first · Requirement "Privacy page reachable without signing in".**
   - Evidence: `privacy.html` is already a static file in `public/` and opens without signing in today.
   - Fix: state that this is existing behaviour that is kept, not a change.
   - Note that Cloudflare Pages redirects `/privacy.html` to `/privacy` (pretty URLs). Give Play the final URL, and write the scenario so it accepts either form.
   - If Q1/Q6 is answered yes, add a scenario `Privacy page names the Android app` with the exact Vietnamese sentence, placed next to the iOS sentence, so the test can assert it beside `privacy.test.ts`.

10. **fix-first · Proposal, open question 7 ("Packaging").**
    - It is worded as a stakeholder choice, but the proposal says the SA confirms it.
    - TWA fits the stakeholder's words: internal testing or a Chrome install, no public listing, and no rebuild per web change.
    - Fix: keep it as a one-line confirmation (A1), not an open choice. Say what it costs: no offline bundle, and it depends on Chrome.

11. **note · Non-member scenario reachability.** A non-member can install only if the owner adds their Gmail to the tester list. The scenario is still worth keeping, because membership, not the tester list, protects the data (`member-invite.md`).

12. **note · Android back button and unsaved input.** In a TWA these behave as in Chrome: back walks the web history, and back on the first page closes the app. Android may kill a backgrounded TWA, just as it kills a Chrome tab, and the requirement "Web app unchanged" covers that. Nothing to add unless the stakeholder wants different behaviour.

## Questions for the stakeholder (Vietnamese)

Q1. **Thứ tự gộp nhánh iOS và trang quyền riêng tư (App Android, `privacy.html`).** Nhánh `change/ios-app-testflight` đã xong nhưng chưa gộp vào `main`. Nhánh Android tách từ `main` nên chưa có câu về iPhone trong trang quyền riêng tư. Hai nhánh sửa cùng một đoạn nên sẽ đụng nhau.
- (a, khuyên) Gộp nhánh iOS vào `main` trước, rồi đưa nhánh Android lên trên `main` mới trước khi thiết kế. Câu Android được thêm cạnh câu iPhone, và không phải sửa đụng độ về sau.
- (b) Làm Android trước, nhánh nào gộp sau thì tự sửa đụng độ. Nhanh hơn bây giờ nhưng dễ mất câu iPhone hoặc làm hỏng bài kiểm tra của iOS.
- (c) Bỏ qua trang quyền riêng tư trong đợt này. Trang sẽ không nhắc tới app Android.

Q2. **Khóa ký app Android.**
- (a, khuyên) Bật Play App Signing. Anh giữ khóa tải lên (upload key) và mật khẩu trong trình quản lý mật khẩu, kèm một bản sao ngoại tuyến. Nếu mất khóa tải lên thì xin Google đặt lại, app vẫn giữ nguyên.
- (b) Tự giữ khóa ký app. Nếu mất khóa thì phải tạo app mới, và cả 10–12 người phải gỡ ra cài lại.

Q3. **Địa chỉ web mà app Android mở.** Địa chỉ này cũng là nơi đặt tệp asset links. Anh cho biết chính xác địa chỉ đang chạy thật (đang dùng cho đăng nhập Google).
- (a, khuyên) Dùng địa chỉ `*.pages.dev` hiện tại. Miễn phí.
- (b) Mua tên miền riêng. Tốn phí hằng năm. Đổi tên miền về sau thì phải làm bản Android mới và sửa cấu hình đăng nhập Google.

Q4. **Tài khoản Google Play Console.** Tài khoản Google thường chưa phải tài khoản nhà phát triển. Đăng ký tốn 25 USD một lần, cần xác minh danh tính bằng giấy tờ, và cần có một điện thoại Android để Play Console xác minh.
- (a, khuyên) Anh đăng ký, trả phí và là chủ tài khoản. Anh tự thêm Gmail của thành viên mới vào danh sách thử nghiệm nội bộ (tối đa 100 người, nên 12 người vẫn dư).
- (b) Chưa đăng ký. Cả nhóm chỉ cài bản web từ Chrome. Đợt này chỉ hoàn thiện manifest và biểu tượng.

Q5. **Tên gói app Android (không bao giờ đổi được sau lần tải lên đầu tiên).**
- (a, khuyên) `vn.calislvt.app`, trùng mã của app iPhone. Hai kho tách biệt nên không xung đột.
- (b) Một tên khác do anh chọn.

Q6. **Đăng nhập và thông báo trong app Android nếu thử trên điện thoại không chạy.**
- (a, khuyên) Anh thử trên một điện thoại trước khi mời mọi người, theo danh sách (a)–(g) ở trên. Nếu một phần không chạy thì vẫn phát hành, và phần đó dùng bản web. Máy không có Chrome thì app mở trong trình duyệt có thanh địa chỉ, không dùng WebView, vì Google chặn đăng nhập trong WebView.
- (b) Dừng lại và lên kế hoạch làm bản Android gốc (đăng nhập và thông báo kiểu native). Tốn công hơn nhiều.

## Assumptions to confirm (Vietnamese, one line each)

- A1. Đóng gói bằng Trusted Web Activity: app luôn mở bản web đang chạy, sửa web không cần làm bản Android mới, nhưng không chạy khi không có mạng và cần có Chrome.
- A2. Trang quyền riêng tư thêm một câu nói app có bản Android qua thử nghiệm nội bộ của Google Play (nếu Q1 là a hoặc b).
- A3. Mở app khi không có mạng thì hiện như Chrome hiện nay, không thêm trang ngoại tuyến riêng.
- A4. Ai cài cả bản web từ Chrome lẫn app Android trên cùng một máy thì hướng dẫn khuyên giữ một trong hai.

## Notes for the design

- N1. Bubblewrap CLI, a JDK and the Android SDK are a new toolchain. Record it as an architecture decision, and decide whether the Android project folder (`apps/android/`) is committed or generated.
- N2. Choose the Custom Tab fallback (never the WebView fallback) in the TWA config, and enable notification delegation and `POST_NOTIFICATIONS`.
- N3. Target the API level that Play currently requires, and read the requirement at build time, not from memory.
- N4. The notification icon in `sw.js` is `/icon.svg`. The Android status-bar badge is monochrome, so check how it looks on the phone (test (e)). Changing it is out of scope unless it looks broken.
- N5. Confirm that Vite copies the dot-folder `public/.well-known/` into `dist/` and that Cloudflare Pages serves it without the SPA fallback.

## PO fixes applied (2026-12-21)

1. Applied. Requirement replaced by `Testers invited only after asset links match`: no tester is invited and the change is not done until the deployed file holds the Play app-signing SHA-256; placeholder allowed until the first upload. Scenarios `Placeholder fingerprint fails the asset links check`, `Project check ignores the placeholder`, `Real fingerprint passes the asset links check`. Upload-key fingerprint allowed as an optional second entry. Step order is in the guide requirement and the proposal.
2. Applied. SVG purpose changes from `any maskable` to `any`; new scenario `SVG icon is no longer maskable`; `theme_color` `#1D6A4F` and `background_color` `#EDF0EB` in `Manifest lists PNG icons 192 and 512`. Maskable PNG: own entry, `maskable` only, ≥512, opaque, `#1D6A4F` edge to edge, artwork about 80% inside the 40%-radius circle.
3. Applied. `Built site serves asset links as JSON` (file in `apps/web/dist/.well-known/`, preview 200, `application/json`, no redirect, not HTML) and `Production site serves asset links as JSON` (manual, after deploy). `Fingerprints have the SHA-256 form` now names the key each fingerprint belongs to.
4. Applied. The eight scenarios now carry "checked by hand, not by an automated test".
5. Applied. New automated scenario `Maskable icon background fills the square` (corner pixels and every pixel outside the 40%-radius circle opaque `#1D6A4F`); the visual check stays manual.
6. Applied. `Member signs in with Google in the Android app` allows the Google page's top bar during sign-in; afterwards Lịch, full screen, no Chrome tab left open.
7. Applied. Manual scenarios added: `Asset links mismatch shows the address bar`, `Notification tap opens the Android app`, `Both installs on one phone give one notification`, `Phone without usable Chrome`, `No network opens as in Chrome today`.
8. Applied. Guide requirement covers identity and Android-device verification, App content (privacy URL, Data safety with body metrics as Health and fitness, content rating, target audience, Health apps declaration), target API level and the step order; scenarios `Guide lists the steps in order`, `Guide covers Play's App content`, `Guide explains the 12-tester rule is not about the group`.
9. Applied. Privacy requirement states existing behaviour that is kept and accepts `/privacy.html` or `/privacy`. The scenario `Privacy page names the Android app` waits for A2; it is added with the exact sentence once A2 is confirmed.
10. Applied. Proposal question 7 is now assumption A1 (one-line confirmation); proposal and `knowledge/decisions/android-app.md` list Q1–Q6 and A1–A4 as the SA wrote them.

## Stakeholder answers at Gate 1 (2026-12-21)

- Q1 → (a) Merge `change/ios-app-testflight` into `main` first, then rebase `change/play-store-twa` on the new `main` before the EA. The merge into `main` is a separate GATE 2 action with its own consent (proposal, Impact).
- Q2 → (a) Play App Signing on; upload key and password in a password manager plus one offline copy.
- Q3 → (a) The current `*.pages.dev` address. The stakeholder gives the exact address before deploy; it is fixed in the Android build (proposal, Impact).
- Q4 → (a) The stakeholder registers, pays 25 USD once, verifies identity and an Android device, owns the account and adds each tester's Gmail (up to 100).
- Q5 → (a) `vn.calislvt.app`.
- Q6 → (a) Test on one phone first; a failing part (Google sign-in or notifications) uses the web version; no WebView; a phone without Chrome opens in a browser with an address bar. Scenario `Phone without usable Chrome` now says the web version stays usable there.
- A1–A4 → confirmed as written. For A2 the spec gains requirement and scenario `Privacy page names the Android app` with the exact sentence "Bản Android được cài qua chương trình thử nghiệm nội bộ của Google Play, chỉ dành cho thành viên trong nhóm.", placed right after the iOS sentence, keeping every iOS sentence (so `privacy.test.ts` from the iOS change still passes).

Decision `knowledge/decisions/android-app.md` records the same answers and stays `draft` until the stakeholder explicitly approves the BR.
