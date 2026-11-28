# membership Specification

## Purpose

Defines who belongs to a training group, what role and level each person has, and how new people join safely without manual database work.

## Requirements

### Requirement: One leader per group
Each group SHALL have exactly one member with the role leader; every other member SHALL have the role member.

#### Scenario: Group is created with its first leader
- **WHEN** the system is bootstrapped with a group and its first account
- **THEN** that account is the leader of the group

#### Scenario: Joining never creates a second leader
- **WHEN** a person joins the group with a valid invite code
- **THEN** the person's role is member

### Requirement: Invite codes
The leader SHALL be able to create an invite code that is valid for seven days. Creating a new code SHALL invalidate any previous code of the same group. Only the leader SHALL create codes.

#### Scenario: Leader creates a code
- **WHEN** the leader creates an invite code
- **THEN** the code expires seven days later
- **AND** earlier codes of the group no longer work

#### Scenario: A member cannot create codes
- **WHEN** a member who is not the leader tries to create an invite code
- **THEN** the request is rejected

### Requirement: Joining with a code
A signed-in person SHALL join a group by entering a valid, unexpired code; they SHALL start at level base. Invalid or expired codes SHALL be rejected with a clear message.

#### Scenario: Valid code
- **WHEN** a signed-in person enters a valid code with a display name
- **THEN** they become a member of the group at level base

#### Scenario: Expired code
- **WHEN** a person enters a code whose seven days have passed
- **THEN** they are not added and are told the code has expired

#### Scenario: Already a member
- **WHEN** a member enters a valid code for their own group again
- **THEN** their role and level stay unchanged

### Requirement: Levels
The leader SHALL be able to set any member's level to base, mid or adv. Members SHALL NOT change levels.

#### Scenario: Leader changes a level
- **WHEN** the leader sets Đông's level to mid
- **THEN** Đông's level is mid

#### Scenario: Member tries to change a level
- **WHEN** a member tries to change any level, including their own
- **THEN** the change is rejected

### Requirement: Group visibility
Members SHALL see the names, avatars, roles and levels of the people in their own group and nothing about other groups.

#### Scenario: Reading another group
- **WHEN** a member reads members of a group they do not belong to
- **THEN** no rows are returned
