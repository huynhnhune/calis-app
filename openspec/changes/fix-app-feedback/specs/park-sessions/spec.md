# Spec Delta

## MODIFIED Requirements

### Requirement: Attendance answers
A member SHALL answer a session with either "going" or "not going"; there SHALL be no "maybe". The list of people going SHALL be visible to the group. Once a member has checked in to a session, their answer SHALL stay "going": answering "not going" or confirming the day as anything other than park SHALL be rejected, and the answer buttons SHALL be hidden. The attendance line SHALL count each member once: checked in, else going, else not going.

#### Scenario: Going
- **WHEN** Leo answers going
- **THEN** Leo is counted among the people going

#### Scenario: No change of answer after check-in
- **GIVEN** Leo checked in to today's session
- **WHEN** Leo answers not going, or confirms today as rest or clears it
- **THEN** the request is rejected, Leo stays going, and the session card shows "0 sẽ đến · 1 đã check-in" without the Tham gia and Không buttons

#### Scenario: An answer shows at once
- **WHEN** Leo taps Tham gia
- **THEN** the button shows as chosen before the server replies
