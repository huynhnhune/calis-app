# Spec Delta

## Purpose

Reminds and informs members at the right moment without requiring them to open the app.

## ADDED Requirements

### Requirement: Evening reminder
At 21:00 in the group's time zone, members who planned to train today and have not completed or confirmed rest SHALL receive one reminder.

#### Scenario: Unfinished training day
- **GIVEN** Becky planned to train today and has not completed
- **WHEN** it is 21:00
- **THEN** Becky receives one reminder

### Requirement: Event notifications
Members SHALL be notified when they are poked, when a session they answered is cancelled, and when the leader assigns them a personal workout.

#### Scenario: Session cancelled
- **GIVEN** Leo answered going to Tuesday's session
- **WHEN** the leader cancels it
- **THEN** Leo receives a notification with the reason

### Requirement: Opt-in subscriptions
Notifications SHALL be sent only to devices whose owner allowed them; a member SHALL be able to turn them off.

#### Scenario: No permission
- **WHEN** a member has not allowed notifications
- **THEN** no notification is sent to that member
