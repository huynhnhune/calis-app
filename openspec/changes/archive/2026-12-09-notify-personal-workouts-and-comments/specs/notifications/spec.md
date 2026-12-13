## MODIFIED Requirements

### Requirement: Event notifications
Members SHALL be notified when they are poked, when a session they answered is cancelled, when the leader assigns or changes their personal workout, and when someone else comments on their post. Assigning a personal workout for several days at once SHALL send one notification naming the leader and the days; changing a day that already had the member's workout SHALL say it was changed. Reactions SHALL NOT send notifications.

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

#### Scenario: Comment on my post
- **GIVEN** Becky's check-in is on the group feed
- **WHEN** Đông comments on it, Becky comments on it and Đông reacts to it
- **THEN** Becky receives one notification with Đông's name and comment
