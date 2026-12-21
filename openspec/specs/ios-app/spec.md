# ios-app Specification

## Purpose

How the group installs and uses the iOS app (a shell around the web app, distributed by a public TestFlight link): sign-in with Google, the same group data and rules as the web, Apple's review through a separate demo group, the unsaved workout across a WebView reload, and the web app staying unchanged alongside it.

## Requirements

### Requirement: Install the iOS app from a public TestFlight link
The iOS app SHALL be a signed .ipa from the group's Apple Developer account, installed through a public TestFlight link, not with a free Apple ID signature that expires after 7 days. Anyone with the link can install it, so membership SHALL protect the group's data: a person who installs the app without being a member sees only `Vào nhóm`. The two install scenarios are manual checks.

#### Scenario: Member installs from the TestFlight link
- **GIVEN** Leo has the iOS app's public TestFlight link and an iPhone on iOS 16.4 or later
- **WHEN** Leo opens the link, installs the app from TestFlight and opens it
- **THEN** the app opens on the sign-in screen with `Đăng nhập bằng Google`

#### Scenario: Stranger with the link sees only the code entry
- **GIVEN** a person outside the group installed the app from the public link
- **WHEN** they sign in with their Google account
- **THEN** they see only the code entry `Vào nhóm`, no tabs and no group data

#### Scenario: Installed build still opens after seven days
- **GIVEN** Leo installed a TestFlight build of the iOS app eight days ago
- **WHEN** Leo opens the app
- **THEN** the app opens and Leo is still signed in
- **AND** this is checked by hand, not by an automated test

### Requirement: Apple's review uses a separate demo group
Each new version SHALL pass Beta App Review before external testers get it. The reviewer SHALL sign in with a demo Google account that is a member of a separate demo group in the same project. The demo account SHALL see only the demo group, and members of the real group SHALL see nothing of the demo group.

#### Scenario: Demo account sees only the demo group
- **GIVEN** the demo Google account is a member of the demo group
- **WHEN** it signs in on the iOS app
- **THEN** it sees the demo group's Lịch screen and no member, workout, photo or post of the real group

#### Scenario: Real member sees nothing of the demo group
- **GIVEN** Leo is a member of the real group
- **WHEN** Leo opens Nhóm on the iOS app or the web app
- **THEN** no member, post or challenge of the demo group is shown

#### Scenario: Reviewer signs in with the demo account
- **GIVEN** a build submitted for Beta App Review with the demo account's sign-in notes
- **WHEN** the reviewer follows the notes
- **THEN** the reviewer reaches the demo group's Lịch screen
- **AND** this is checked by hand, not by an automated test

### Requirement: Privacy page names the iOS app
The privacy policy page whose URL is given to TestFlight SHALL say that the app is also an iOS app installed through TestFlight, and that when notifications are on in the iOS app, the iPhone's notification token is stored to send them. The rest of the page SHALL stay as it is.

#### Scenario: Privacy page mentions the iOS app and its notification token
- **WHEN** a person opens the privacy policy page
- **THEN** it says the app is also on iPhone through TestFlight
- **AND** it says the iPhone's notification token is stored only when notifications are on in the iOS app

### Requirement: New build before the TestFlight build expires
A TestFlight build expires 90 days after upload. The person who uploads builds SHALL upload a new build before the current one expires. When a build has expired, a member SHALL be able to keep using the group through the web app with the same Google account until the next build. Both scenarios are manual checks.

#### Scenario: New build uploaded before day 90
- **GIVEN** the current TestFlight build was uploaded 80 days ago
- **WHEN** the person who uploads builds checks TestFlight
- **THEN** a new build is uploaded before day 90 and members can install it from TestFlight

#### Scenario: Expired build sends the member to the web app
- **GIVEN** the TestFlight build on Leo's iPhone has expired and no new build is out yet
- **WHEN** Leo opens the web app and signs in with the same Google account
- **THEN** Leo sees the Lịch screen with his own data, as on the iOS app

### Requirement: Sign in on the iOS app with Google
On the iOS app people SHALL sign in with Google and nothing else, as on the web: one button `Đăng nhập bằng Google`, no email field, no code and no password. The same Google account SHALL reach the same account, membership, role and level on the web app and the iOS app. A first sign-in SHALL create the account and show the code entry `Vào nhóm`.

#### Scenario: iOS sign-in screen offers only Google
- **GIVEN** a person who is not signed in on the iOS app
- **WHEN** they open the app
- **THEN** they see the button `Đăng nhập bằng Google`
- **AND** there is no email field, no code field and no password field

#### Scenario: Member who joined on the web goes straight in on iOS
- **GIVEN** Leo joined the group on the web app with his Google account
- **WHEN** Leo signs in on the iOS app with the same Google account
- **THEN** Leo sees the Lịch screen and the tabs, without the code entry
- **AND** Leo's role and level are the same as on the web

#### Scenario: First sign-in on iOS shows the code entry
- **GIVEN** a person whose Google account has never signed in to the app
- **WHEN** they sign in with Google on the iOS app
- **THEN** an account is created for them
- **AND** they see only the code entry `Vào nhóm` with `Mã mời` and `Tên hiển thị`

#### Scenario: Cancelled Google sign-in on iOS stays signed out
- **GIVEN** a person on the iOS sign-in screen
- **WHEN** they cancel the Google sign-in or it fails
- **THEN** they are back on the sign-in screen, not signed in
- **AND** they see the message `Đăng nhập Google chưa hoàn tất. Thử lại nhé.`

#### Scenario: Reopening the iOS app keeps a member signed in
- **GIVEN** Leo is signed in on the iOS app and is a member
- **WHEN** Leo closes the app and opens it again
- **THEN** Leo sees the Lịch screen without signing in again

#### Scenario: Member signs out on the iOS app
- **GIVEN** Leo is signed in on the iOS app
- **WHEN** Leo signs out from the Tôi tab
- **THEN** Leo sees the sign-in screen and no group data
- **AND** reopening the app still shows the sign-in screen

#### Scenario: Signing out on iOS keeps the web signed in
- **GIVEN** Leo is signed in on the web app and on the iOS app
- **WHEN** Leo signs out on the iOS app
- **THEN** Leo is still signed in on the web app

### Requirement: Same group data and rules on the iOS app
The iOS app SHALL meet every requirement of the existing specs `membership`, `training-calendar`, `daily-log`, `park-sessions`, `workout-library`, `workout-assignment`, `challenges`, `community`, `profile`, `notifications` and `app-shell`, except `app-shell` Trial mode and the Safari-only scenario "iPhone app not on the Home Screen". It SHALL show the same group data as the web app.

#### Scenario: Day completed on iOS shows on the web
- **GIVEN** Leo has today's workout open on the iOS app
- **WHEN** Leo completes the day on the iOS app
- **THEN** the web app shows Leo's day as completed

#### Scenario: Member on iOS has no Giao bài tab
- **WHEN** Leo, a member, opens the iOS app
- **THEN** Leo sees the tabs Lịch, Tập chung, Nhóm and Tôi, and no Giao bài tab

#### Scenario: Leader on iOS sees Giao bài
- **WHEN** Phi Le opens the iOS app
- **THEN** Phi Le also sees the Giao bài tab

#### Scenario: Hidden body metrics stay hidden on iOS
- **GIVEN** Becky set her body metrics to hidden
- **WHEN** Leo opens Becky's profile on the iOS app
- **THEN** Leo sees none of Becky's body metrics

### Requirement: Phone layout on the iOS app
The iOS app SHALL support iOS 16.4 and later on screens from 375pt wide, and SHALL follow the same phone layout rules as the web app there: nothing scrolls sideways, every control is at least 44pt tall, no text is smaller than 11pt, and the interface is in Vietnamese with the standard metric names in English.

#### Scenario: Smallest supported iPhone
- **GIVEN** a 375pt wide iPhone on iOS 16.4
- **WHEN** each tab is opened
- **THEN** nothing scrolls sideways, every control is at least 44pt tall and no text is under 11pt

### Requirement: Unsaved workout on the iOS app
On the iOS app the leader's unsaved `Bài mới` or `Sửa bài` SHALL be kept while the leader moves between tabs or leaves the app for a moment, and signing out with it SHALL ask first with the confirm dialog `Bỏ thay đổi?`, as on the web.

#### Scenario: Switching tabs on iOS keeps the unsaved workout
- **GIVEN** Phi Le has an unsaved `Bài mới` on the iOS app
- **WHEN** Phi Le opens the Lịch tab and comes back to Giao bài
- **THEN** the editor shows the unsaved workout as it was

#### Scenario: Leaving the iOS app for a moment keeps the unsaved workout
- **GIVEN** Phi Le has an unsaved `Sửa bài` on the iOS app
- **WHEN** Phi Le switches to another app and back without the app being closed
- **THEN** the editor shows the unsaved workout as it was

#### Scenario: Sign-out on iOS with an unsaved workout asks first
- **GIVEN** Phi Le has an unsaved `Sửa bài` on the iOS app and opens the Tôi tab
- **WHEN** Phi Le signs out
- **THEN** the confirm dialog `Bỏ thay đổi?` asks before signing out

### Requirement: Web app keeps working alongside the iOS app
Adding the iOS app SHALL NOT change the web app for anyone, apart from the privacy page text: its address, Google sign-in, screens, Web Push (including sign-out keeping notifications) and trial mode SHALL work as before, and a member who never installs the iOS app SHALL keep using the web app alone.

#### Scenario: Web sign-in unchanged after the iOS app
- **GIVEN** the iOS app has been released to TestFlight
- **WHEN** Leo signs in on the web app with Google
- **THEN** Leo sees the Lịch screen as before, without the code entry

#### Scenario: Web-only member keeps web notifications
- **GIVEN** Becky never installed the iOS app and turned notifications on in the web app
- **WHEN** Becky is poked
- **THEN** Becky's web device receives the notification

#### Scenario: Web sign-out still keeps notifications
- **GIVEN** Becky turned notifications on in the web app and signed out there
- **WHEN** Becky is poked
- **THEN** that web device still receives the notification, as today

#### Scenario: Trial mode unchanged on the web
- **GIVEN** the web trial build
- **WHEN** it opens
- **THEN** it shows the sample group's calendar and the member picker switches member, as before
