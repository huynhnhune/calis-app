# notifications Specification

## Purpose

Reminds and informs members at the right moment without requiring them to open the app.

## Requirements

### Requirement: Evening reminder
At 21:00 in the group's time zone, members who planned to train today and have not completed or confirmed rest SHALL receive one reminder.

#### Scenario: Unfinished training day
- **GIVEN** Becky planned to train today and has not completed
- **WHEN** it is 21:00
- **THEN** Becky receives one reminder

### Requirement: Event notifications
Members SHALL be notified when they are poked, when a session they answered is cancelled, when the leader or the vice lead assigns or changes their personal workout, and when someone else comments on their post. Assigning a personal workout for several days at once SHALL send one notification naming who assigned it and the days; it SHALL say changed only when every one of those days already had the member's workout. Deleting a workout and reacting SHALL NOT notify.

#### Scenario: Session cancelled
- **GIVEN** Leo answered going to Tuesday's session
- **WHEN** the leader cancels it
- **THEN** Leo receives a notification with the reason

#### Scenario: Personal workout for several days
- **WHEN** the leader assigns Đông a personal workout for four days at once
- **THEN** Đông receives one notification naming the leader and the four days

#### Scenario: Personal workout edited
- **GIVEN** Đông has a personal workout today
- **WHEN** the leader saves a change to it
- **THEN** Đông receives a notification that the workout was changed

#### Scenario: New and replaced days together
- **GIVEN** Đông has a personal workout on Friday and none on Saturday
- **WHEN** the leader assigns Đông a personal workout for Friday and Saturday at once
- **THEN** Đông receives one notification that a workout was assigned for the two days, not that it was changed

#### Scenario: Personal workout deleted
- **GIVEN** Đông has a personal workout on Friday
- **WHEN** the leader deletes it
- **THEN** no notification is sent to Đông

#### Scenario: Comment on my post
- **GIVEN** Becky's check-in is on the group feed
- **WHEN** Đông comments on it, Becky comments on it and Đông reacts to it
- **THEN** Becky receives one notification with Đông's name and comment

#### Scenario: Personal workout from the vice lead names the vice lead
- **GIVEN** Đông is the vice lead
- **WHEN** Đông assigns Leo a personal workout for Friday and Saturday at once
- **THEN** Leo receives one notification naming Đông and the two days

#### Scenario: Session cancelled by the vice lead
- **GIVEN** Đông is the vice lead and Leo answered going to Tuesday's session
- **WHEN** Đông cancels it with the reason "Trời mưa"
- **THEN** Leo receives a notification with "Trời mưa"

#### Scenario: Notification settings name the vice lead
- **GIVEN** Leo has notifications off
- **WHEN** Leo opens the notification settings in the Tôi tab
- **THEN** the text says `khi trưởng nhóm hoặc vice lead giao hoặc sửa bài riêng cho bạn`

### Requirement: Opt-in subscriptions
Notifications SHALL be sent only to devices whose owner allowed them; a member SHALL be able to turn them off.

#### Scenario: No permission
- **WHEN** a member has not allowed notifications
- **THEN** no notification is sent to that member

#### Scenario: Turn notifications on
- **WHEN** Leo taps "Bật thông báo" in the Profile tab and allows notifications
- **THEN** Leo's device is saved as a subscription

#### Scenario: Turn notifications off
- **GIVEN** Becky turned notifications on on her only device
- **WHEN** Becky turns them off and is then poked
- **THEN** no notification is queued for Becky

#### Scenario: iPhone app not on the Home Screen
- **WHEN** Leo opens the Profile tab in Safari on an iPhone
- **THEN** Leo sees how to add the app to the Home Screen instead of the button

### Requirement: Delivery
Queued notifications SHALL be delivered at most once, in Vietnamese, to every device of the member; a device the push service reports as gone SHALL be removed.

#### Scenario: Delivered once
- **GIVEN** a queued poke for Becky
- **WHEN** two deliveries run at the same time
- **THEN** only one of them receives the poke

#### Scenario: Message text
- **WHEN** a session-cancelled notification with the reason "Trời mưa" is delivered
- **THEN** the message title is "Buổi tập chung bị hủy" and its body contains "Trời mưa"

#### Scenario: Gone device
- **GIVEN** Becky has two devices and one of them was uninstalled
- **WHEN** a notification is delivered
- **THEN** the other device receives it and the uninstalled device is removed

### Requirement: Opt-in on the iOS app
On the iOS app a member SHALL turn notifications on only by opening `Thông báo` in the Tôi tab, tapping `Bật thông báo` and allowing them; the app SHALL NOT ask when it opens. Allowing SHALL save this iPhone as one of the member's devices; turning off SHALL remove only this iPhone. After a refusal the app SHALL say how to allow notifications in the iPhone's Settings.

#### Scenario: iOS app does not ask on launch
- **GIVEN** Leo has never turned notifications on in the iOS app
- **WHEN** Leo opens the iOS app
- **THEN** no notification permission prompt is shown

#### Scenario: Turn notifications on in the iOS app
- **WHEN** Leo opens `Thông báo` in the Tôi tab of the iOS app, taps `Bật thông báo` and allows notifications
- **THEN** Leo's iPhone is saved as one of Leo's devices

#### Scenario: Refused permission on iOS saves no device
- **WHEN** Leo opens `Thông báo` in the Tôi tab of the iOS app, taps `Bật thông báo` and does not allow notifications
- **THEN** no device is saved for that iPhone and no notification is sent to it

#### Scenario: Blocked notifications on iOS point to Settings
- **GIVEN** Leo refused notifications on the iOS app
- **WHEN** Leo opens `Thông báo` in the Tôi tab
- **THEN** Leo sees `Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.`
- **AND** there is no `Bật thông báo` button

#### Scenario: iOS app shows the button, not the Home Screen hint
- **WHEN** Leo opens `Thông báo` in the Tôi tab of the iOS app
- **THEN** Leo sees `Bật thông báo` and no instructions to add the app to the Home Screen

#### Scenario: Turning off on iOS keeps the web device
- **GIVEN** Becky turned notifications on in the web app and in the iOS app
- **WHEN** Becky turns them off in the iOS app and is then poked
- **THEN** Becky's web device receives the notification and her iPhone app does not

### Requirement: Hint against duplicate notifications on the iOS app
While notifications are on in the iOS app, `Thông báo` in the Tôi tab SHALL show one line telling the member to turn off the web app's notifications on this iPhone. The hint SHALL change nothing by itself: the member's web devices keep their notifications until turned off in the web app.

#### Scenario: iOS notifications on shows the web hint
- **GIVEN** Leo turned notifications on in the iOS app
- **WHEN** Leo opens `Thông báo` in the Tôi tab of the iOS app
- **THEN** Leo sees `Nếu đã bật thông báo ở bản web trên iPhone này, hãy mở bản web, vào Tôi → Thông báo → Tắt thông báo để không nhận hai lần.`

#### Scenario: iOS notifications off shows no web hint
- **GIVEN** Leo has not turned notifications on in the iOS app
- **WHEN** Leo opens `Thông báo` in the Tôi tab of the iOS app
- **THEN** the line about the web app's notifications is not shown

#### Scenario: Web hint leaves the web device on
- **GIVEN** Leo turned notifications on in the web app on his iPhone's Home Screen and then in the iOS app
- **WHEN** Becky pokes Leo before Leo turns anything off
- **THEN** the web app and the iOS app each show the poke once

### Requirement: Sign-out on the iOS app stops that iPhone's notifications
Signing out on the iOS app SHALL turn off notifications for that iPhone only; the member's other devices SHALL keep theirs. After signing in again the member SHALL turn them on again with `Bật thông báo`. If the leader keeps an unsaved workout at the sign-out question, nothing SHALL be turned off.

#### Scenario: Sign-out on iOS stops that iPhone's notifications
- **GIVEN** Leo turned notifications on in the iOS app and signed out there
- **WHEN** Becky pokes Leo
- **THEN** Leo's iPhone app shows no notification

#### Scenario: Sign-out on iOS keeps the web device's notifications
- **GIVEN** Leo turned notifications on in the web app and in the iOS app
- **WHEN** Leo signs out on the iOS app and Becky then pokes him
- **THEN** Leo's web device receives the poke

#### Scenario: Signing in again on iOS shows Bật thông báo
- **GIVEN** Leo signed out on the iOS app while its notifications were on
- **WHEN** Leo signs in again and opens `Thông báo` in the Tôi tab
- **THEN** Leo sees `Bật thông báo`

#### Scenario: Keeping the workout at sign-out keeps notifications
- **GIVEN** Phi Le has notifications on in the iOS app and an unsaved `Sửa bài`
- **WHEN** Phi Le signs out and chooses to keep working at `Bỏ thay đổi?`
- **THEN** Phi Le's iPhone still receives notifications

### Requirement: Delivery to the iOS app
Notifications queued in `notification_queue` SHALL also be delivered to the member's iOS app devices through APNs, at most once per device, with the same Vietnamese text as Web Push. A device APNs reports as no longer valid SHALL be removed.

#### Scenario: Poke reaches the iOS app
- **GIVEN** Leo turned notifications on in the iOS app
- **WHEN** Becky pokes Leo
- **THEN** Leo's iPhone shows one notification for the poke

#### Scenario: Same text on iOS as on the web
- **WHEN** a session-cancelled notification with the reason "Trời mưa" is delivered to the iOS app
- **THEN** the title is "Buổi tập chung bị hủy" and the body contains "Trời mưa"

#### Scenario: Web and iOS devices both receive
- **GIVEN** Becky turned notifications on in the web app and in the iOS app
- **WHEN** the 21:00 reminder is queued for Becky
- **THEN** Becky's web device and her iPhone app each receive it once

#### Scenario: Uninstalled iOS app is removed
- **GIVEN** Leo turned notifications on in the iOS app and then deleted the app
- **WHEN** a notification for Leo is delivered and APNs reports the device as no longer valid
- **THEN** that iPhone is removed from Leo's devices and Leo's other devices still receive it

### Requirement: Tapping a notification on the iOS app
Tapping a notification on the iOS app SHALL open the app on the same tab as on the web: a cancelled park session on Tập chung, a comment on Nhóm, and a reminder, a poke or a personal workout on Lịch. A notification that arrives while the app is open SHALL also be shown as a banner.

#### Scenario: Tapping a reminder on iOS opens Lịch
- **WHEN** Leo taps the 21:00 reminder on his iPhone
- **THEN** the iOS app opens on the Lịch tab

#### Scenario: Tapping a poke on iOS opens Lịch
- **WHEN** Leo taps a poke notification on his iPhone
- **THEN** the iOS app opens on the Lịch tab

#### Scenario: Tapping a personal workout on iOS opens Lịch
- **WHEN** Leo taps the notification `Bạn có bài tập riêng` on his iPhone
- **THEN** the iOS app opens on the Lịch tab

#### Scenario: Tapping a cancelled session on iOS opens Tập chung
- **WHEN** Leo taps the notification `Buổi tập chung bị hủy` on his iPhone
- **THEN** the iOS app opens on the Tập chung tab

#### Scenario: Tapping a comment on iOS opens Nhóm
- **WHEN** Becky taps the notification that Đông commented on her post
- **THEN** the iOS app opens on the Nhóm tab

#### Scenario: Notification while the iOS app is open shows a banner
- **GIVEN** Leo has the iOS app open on the Nhóm tab
- **WHEN** Becky pokes Leo
- **THEN** a banner with the poke is shown and Leo stays on the Nhóm tab until he taps it
