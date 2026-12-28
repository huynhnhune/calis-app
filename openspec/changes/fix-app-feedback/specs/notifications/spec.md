# Spec Delta

## MODIFIED Requirements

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
- **GIVEN** Becky's streak milestone is on the group feed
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
