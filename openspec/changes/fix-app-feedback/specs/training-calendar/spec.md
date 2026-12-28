# Spec Delta

## MODIFIED Requirements

### Requirement: Who trains on a day
For any day, members SHALL see who confirmed park, who confirmed self, who rests (confirmed or planned) and who has not confirmed. The one-line summary SHALL count every group, resting included.

#### Scenario: Group summary
- **GIVEN** three members confirmed self-training and one has a planned rest day
- **WHEN** a member opens the day
- **THEN** the summary shows three self-training, one resting and the rest not confirmed

#### Scenario: Everyone resting
- **GIVEN** both members of a group rest today
- **WHEN** a member opens today
- **THEN** the summary reads "2 nghỉ", not "Chưa ai xác nhận"

## ADDED Requirements

### Requirement: Rest-day self-training
On a planned rest day without a workout, a member who chose self-training SHALL be able to complete it as an extra day. The completion card SHALL appear only after that choice, and no "workout not assigned" warning SHALL be shown for such a day. A day choice SHALL show at once, before the server replies.

#### Scenario: Self-training on a rest day
- **GIVEN** today is a planned rest day for Leo and he has no workout
- **WHEN** Leo has not chosen yet
- **THEN** only the choices are shown
- **WHEN** Leo chooses Tự tập and taps Hoàn thành buổi tự tập
- **THEN** the day is completed as an extra day and no "chưa giao bài" warning is shown

#### Scenario: A choice shows at once
- **WHEN** Leo taps Nghỉ
- **THEN** the screen shows Nghỉ as his choice before the server replies
