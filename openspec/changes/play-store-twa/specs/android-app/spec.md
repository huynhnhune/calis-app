# Spec Delta

## Purpose

How the group installs and uses the app on Android: the web app installed from Chrome, or the same web app packaged for Google Play internal testing; the install files the site serves, the public privacy page, the tester list, the signing key and the maintainer guide.

## ADDED Requirements

### Requirement: Install manifest with PNG icons
The site SHALL serve a web app manifest with name `Calis Lê Văn Tám`, short name `Calis LVT`, start URL `/`, standalone display, theme colour `#1D6A4F`, background colour `#EDF0EB`, language `vi`, and PNG icons of 192x192 and 512x512 px for purpose `any`. The existing SVG icon SHALL stay, and its purpose SHALL change from `any maskable` to `any`, because its rounded corners are transparent.

#### Scenario: Manifest lists PNG icons 192 and 512
- **WHEN** the built site's `/manifest.webmanifest` is read
- **THEN** it has name `Calis Lê Văn Tám`, short name `Calis LVT`, start URL `/`, display `standalone`, `theme_color` `#1D6A4F`, `background_color` `#EDF0EB` and language `vi`
- **AND** it lists a `image/png` icon of `192x192` and one of `512x512` for purpose `any`

#### Scenario: SVG icon is no longer maskable
- **WHEN** the built manifest is read
- **THEN** it still lists `/icon.svg`, with purpose `any` only, and no icon is marked both `any` and `maskable`

#### Scenario: Every manifest icon is served at its stated size
- **WHEN** each icon `src` in the built manifest is requested
- **THEN** the site answers with the image file, not the app page, and a PNG's pixel size equals its `sizes` value

### Requirement: Maskable icon
The manifest SHALL list its own PNG icon entry with purpose `maskable` only, at least 512x512 px, fully opaque, filled edge to edge with `#1D6A4F`, with the existing artwork scaled to about 80% so it stays inside the centred safe circle whose radius is 40% of the width. Android's round or squircle mask then cuts no part of the drawing.

#### Scenario: Manifest lists a maskable icon
- **WHEN** the built manifest is read
- **THEN** it lists a PNG icon with purpose `maskable` only, of at least `512x512`

#### Scenario: Maskable icon background fills the square
- **WHEN** the maskable PNG's pixels are read
- **THEN** all four corner pixels are opaque `#1D6A4F`
- **AND** every pixel outside the centred circle of radius 40% of the width is opaque `#1D6A4F`

#### Scenario: Maskable icon survives a round mask
- **WHEN** the maskable icon is shown through a circle mask of 80% of its width
- **THEN** the whole drawing is visible and no corner is transparent
- **AND** this is checked by hand on the screenshot, not by an automated test

### Requirement: Install the web app from Chrome on Android
A member SHALL be able to install the web app on an Android phone from Chrome, without Google Play, and open it from its home screen icon in its own window without an address bar.

#### Scenario: Member installs the web app from Chrome
- **GIVEN** Leo opens the production site in Chrome on an Android phone
- **WHEN** Leo chooses Install app and opens the new home screen icon
- **THEN** the app opens without an address bar on the sign-in screen with `Đăng nhập bằng Google`, or on Lịch if Leo is signed in
- **AND** this is checked by hand, not by an automated test

### Requirement: Asset links tie the site to the Android app
The site SHALL serve `/.well-known/assetlinks.json` directly, with status 200, `Content-Type: application/json` and no redirect, holding one statement that grants `delegate_permission/common.handle_all_urls` to the Android app's package name. Its fingerprints SHALL be the Play app-signing key's SHA-256 (required) and MAY add the upload key's SHA-256 (optional, for sideloaded test builds).

#### Scenario: Built site serves asset links as JSON
- **GIVEN** the site is built
- **WHEN** `/.well-known/assetlinks.json` is requested from a preview of the built site
- **THEN** the file exists in `apps/web/dist/.well-known/`, and the answer is 200 with `Content-Type: application/json`, no redirect and not the app's HTML page
- **AND** it parses as a JSON list with one statement: relation `delegate_permission/common.handle_all_urls`, namespace `android_app`, a package name and at least one fingerprint

#### Scenario: Fingerprints have the SHA-256 form
- **WHEN** the asset links file is checked
- **THEN** each fingerprint is 32 upper-case hex pairs joined by colons, and the file or the guide names which key each belongs to: the Play app-signing key, or the upload key

#### Scenario: Production site serves asset links as JSON
- **GIVEN** the site with the asset links file is deployed
- **WHEN** the maintainer requests `/.well-known/assetlinks.json` on the production domain
- **THEN** the answer is 200 with `Content-Type: application/json`, no redirect, and holds the Play app-signing fingerprint
- **AND** this is checked by hand after deploy, not by an automated test

### Requirement: Testers invited only after asset links match
No tester SHALL be invited, and the change SHALL NOT be called done, until the deployed asset links file holds the Play app-signing SHA-256. The fingerprint appears in Play Console only after the first upload, so a marked placeholder MAY sit in the file until then. A separate command, not part of `npm run check`, SHALL fail while the placeholder is there.

#### Scenario: Placeholder fingerprint fails the asset links check
- **GIVEN** the asset links file still holds the placeholder fingerprint
- **WHEN** the separate asset links check runs
- **THEN** it fails, says the fingerprint is a placeholder and names the file

#### Scenario: Project check ignores the placeholder
- **GIVEN** the asset links file still holds the placeholder fingerprint
- **WHEN** `npm run check` runs
- **THEN** the placeholder does not make it fail

#### Scenario: Real fingerprint passes the asset links check
- **GIVEN** the asset links file holds a SHA-256 fingerprint that is not the placeholder
- **WHEN** the separate asset links check runs
- **THEN** it passes

### Requirement: Android app opens the web app full screen
The Android app from Google Play SHALL open the production web app full screen, without a browser address bar, once the site's asset links match the app's signing key. It SHALL show the same screens, data and rules as the web app.

#### Scenario: Tester opens the Android app without an address bar
- **GIVEN** Leo installed the Android app from the internal testing link and the site serves matching asset links
- **WHEN** Leo opens the app
- **THEN** the web app fills the screen with no address bar and shows the sign-in screen or Lịch
- **AND** this is checked by hand, not by an automated test

#### Scenario: Asset links mismatch shows the address bar
- **GIVEN** the deployed asset links file holds the placeholder, a wrong key, or is not deployed
- **WHEN** Leo opens the Android app
- **THEN** the web app still opens but with a bar showing the site's address, the symptom the guide tells the maintainer to look for
- **AND** this is checked by hand, not by an automated test

#### Scenario: Same group data as the web app
- **GIVEN** Leo is signed in on the web app and on the Android app
- **WHEN** Leo opens Lịch in both
- **THEN** both show the same day, workout and confirmations
- **AND** this is checked by hand, not by an automated test

#### Scenario: No network opens as in Chrome today
- **GIVEN** Leo's phone has no network
- **WHEN** Leo opens the Android app
- **THEN** it shows what Chrome shows for the web app today, with no app-specific offline page
- **AND** this is checked by hand, not by an automated test

#### Scenario: Phone without usable Chrome
- **GIVEN** Chrome is disabled or missing on Becky's Android phone
- **WHEN** Becky opens the Android app
- **THEN** the app opens in another browser's tab with an address bar, never inside an embedded WebView, and Becky can still use the web version there
- **AND** this is checked by hand, not by an automated test

### Requirement: Google sign-in inside the Android app
A member SHALL be able to sign in with `Đăng nhập bằng Google` inside the Android app and land back in the app signed in, with the invite code rules unchanged. This is unverified on a real phone.

#### Scenario: Member signs in with Google in the Android app
- **GIVEN** Leo opens the Android app signed out
- **WHEN** Leo taps `Đăng nhập bằng Google` and picks his Google account
- **THEN** during sign-in the Google page may show a top bar with its address
- **AND** afterwards the app shows Lịch signed in as Leo, full screen with no address bar, and no separate Chrome tab is left open
- **AND** this is checked by hand, not by an automated test

#### Scenario: Non-member in the Android app sees only the code entry
- **GIVEN** a person outside the group installed the Android app
- **WHEN** they sign in with their Google account
- **THEN** they see only `Vào nhóm`, no tabs and no group data
- **AND** this is checked by hand, not by an automated test

### Requirement: Notifications inside the Android app
On the Android app, `Thông báo` on the Tôi tab SHALL work as on the web: permission is asked only after `Bật thông báo` is tapped, a turned-on phone receives the group's notifications, and a tap opens the Android app on the notification's screen. This is unverified on a real phone.

#### Scenario: Member turns on notifications in the Android app
- **GIVEN** Leo is signed in on the Android app with notifications off
- **WHEN** Leo taps `Bật thông báo` and allows notifications when Android asks
- **THEN** `Thông báo` shows `Bật`, and a poke from Becky arrives as an Android notification
- **AND** this is checked by hand, not by an automated test

#### Scenario: No permission prompt when the Android app opens
- **WHEN** Leo opens the Android app with notifications off
- **THEN** Android does not ask for notification permission until Leo taps `Bật thông báo`
- **AND** this is checked by hand, not by an automated test

#### Scenario: Notification tap opens the Android app
- **GIVEN** Leo has notifications on in the Android app and the app is closed
- **WHEN** Becky pokes Leo and Leo taps the notification
- **THEN** the Android app opens on the screen the notification names, as on the web
- **AND** this is checked by hand, not by an automated test

#### Scenario: Both installs on one phone give one notification
- **GIVEN** Leo has the web app installed from Chrome and the Android app on the same phone, with notifications on
- **WHEN** Becky pokes Leo
- **THEN** Leo's phone shows one notification for the poke, not two
- **AND** this is checked by hand, not by an automated test

### Requirement: Distribution through internal testing only
The Android app SHALL be offered only on Google Play's internal testing track, with no public store listing. Only Google accounts on the tester list SHALL be able to install it. A new member joins by having their Gmail added to the list; the web app stays open to everyone in the group.

#### Scenario: Tester on the list installs from the opt-in link
- **GIVEN** Leo's Gmail is on the internal testing list
- **WHEN** Leo opens the opt-in link on his Android phone and accepts
- **THEN** Google Play lets Leo install the app
- **AND** this is checked by hand, not by an automated test

#### Scenario: Account not on the tester list cannot install
- **GIVEN** a Google account that is not on the tester list
- **WHEN** it opens the opt-in link
- **THEN** Google Play does not offer the app, and searching Google Play does not find it
- **AND** this is checked by hand, not by an automated test

#### Scenario: Twelfth member is added as a tester
- **GIVEN** the group has 11 testers and a 12th member joins
- **WHEN** the Play Console owner adds the member's Gmail to the list as the guide says
- **THEN** the member can install the app from the opt-in link, with no new build
- **AND** this is checked by hand, not by an automated test

### Requirement: Privacy page reachable without signing in
The privacy policy page already opens without signing in as a static page; this SHALL be kept. Its URL, given to Google Play, SHALL open as its own page and not the app's sign-in screen. Cloudflare Pages may redirect `/privacy.html` to `/privacy`; either form is accepted.

#### Scenario: Privacy page opens without signing in
- **GIVEN** nobody is signed in
- **WHEN** `/privacy.html` or `/privacy` is opened on the built site
- **THEN** the page shows the heading `Chính sách quyền riêng tư` and the contact email, and no sign-in screen

### Requirement: Privacy page names the Android app
The privacy page SHALL add one sentence right after the iOS sentence `Ứng dụng có bản web và bản iPhone, cài qua TestFlight của Apple.`: `Bản Android được cài qua chương trình thử nghiệm nội bộ của Google Play, chỉ dành cho thành viên trong nhóm.` The iOS sentences and the rest of the page SHALL stay as they are.

#### Scenario: Privacy page names the Android app
- **WHEN** a person opens the privacy policy page
- **THEN** it contains `Bản Android được cài qua chương trình thử nghiệm nội bộ của Google Play, chỉ dành cho thành viên trong nhóm.` directly after `Ứng dụng có bản web và bản iPhone, cài qua TestFlight của Apple.`
- **AND** every sentence about the iOS app is still there

### Requirement: Signing key stays out of the repository
The Android signing or upload key and its passwords SHALL never be committed. Files of the key types SHALL be ignored by git.

#### Scenario: Key files are ignored by git
- **WHEN** git is asked whether `android.keystore`, `upload.jks` and `key.properties` at the repository root would be ignored
- **THEN** each is reported as ignored

#### Scenario: No key file is tracked
- **WHEN** the tracked files are listed
- **THEN** none ends in `.keystore` or `.jks`

### Requirement: Maintainer guide for Google Play
A guide in `docs/` SHALL cover, in order: Play identity and Android-device verification; upload key and its backup; build; first upload to internal testing; App content; copying the app-signing SHA-256; filling it in; deploying the site (asked first); checking on a phone; inviting testers; adding a tester; shipping a new build. It SHALL name the target API level Play requires.

#### Scenario: Guide lists the steps in order
- **WHEN** the guide is read
- **THEN** its steps run: key, build, first upload, copy SHA-256, fill in, deploy (asked first), verify on a phone, invite testers

#### Scenario: Guide covers Play's App content
- **WHEN** the guide is read
- **THEN** it covers the privacy policy URL, Data safety (name, email, profile photo, body metrics as Health and fitness data, uploaded photos, push subscription), content rating, target audience and the Health apps declaration

#### Scenario: Guide explains the 12-tester rule is not about the group
- **WHEN** the guide is read
- **THEN** it says Play's "12 testers for 14 days" rule applies only to production access for new personal accounts, is out of scope, and is not about the group's 12 members; internal testing allows up to 100 testers

#### Scenario: Maintainer builds and uploads from the guide
- **GIVEN** a Play Console app on the internal testing track and the guide
- **WHEN** the maintainer follows the guide from a clean checkout
- **THEN** an Android bundle signed with the upload key is built and accepted by internal testing without steps outside the guide
- **AND** this is checked by hand, not by an automated test

### Requirement: Web app unchanged
The web app's screens, rules and behaviour in a browser SHALL stay as they are; this change adds install files and documents only.

#### Scenario: Web journeys still pass
- **WHEN** the end-to-end journeys run against the trial build
- **THEN** every journey that passed before this change still passes
