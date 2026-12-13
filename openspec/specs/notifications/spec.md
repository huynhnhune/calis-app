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
Members SHALL be notified when they are poked, when a session they answered is cancelled, when the leader assigns or changes their personal workout, and when someone else comments on their post. Assigning a personal workout for several days at once SHALL send one notification naming the leader and the days; it SHALL say the workout was changed only when every one of those days already had the member's workout. Deleting a workout and reacting to a post SHALL NOT send notifications.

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

### Requirement: Opt-in subscriptions
Notifications SHALL be sent only to devices whose owner allowed them; a member SHALL be able to turn them off.

#### Scenario: No permission
- **WHEN** a member has not allowed notifications
- **THEN** no notification is sent to that member

#### Scenario: Turn notifications on
- **WHEN** Leo taps "Bật thông báo" in the Profile tab and allows notifications
- **THEN** Leo's device is saved as a subscription

#### Scenario: Turn notifications off
- **GIVEN** Becky turned notifications on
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
