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
A person signed in with Google SHALL join a group by entering a valid, unexpired code and a display name; a code SHALL stay usable by any number of people until it expires or the leader creates a new one; they SHALL start at level base and then see the app. Invalid, replaced or expired codes SHALL be rejected with a Vietnamese message, the person SHALL stay on the code entry, and what they typed SHALL stay in the fields. Joining SHALL be rejected for a person who is not signed in.

#### Scenario: Valid code
- **WHEN** a signed-in person enters a valid code with a display name
- **THEN** they become a member of the group at level base
- **AND** they see the Lịch screen and the tabs

#### Scenario: Expired code
- **WHEN** a person enters a code whose seven days have passed
- **THEN** they are not added and see `Mã mời đã hết hạn. Nhờ anh Phi Le tạo mã mới.`
- **AND** they stay on the code entry with the code and name they typed

#### Scenario: Invalid code shows a Vietnamese message
- **WHEN** a signed-in person enters a code that does not exist
- **THEN** they are not added and see `Mã mời không đúng. Kiểm tra lại giúp mình nhé.`
- **AND** they stay on the code entry with the code and name they typed

#### Scenario: Replaced code is rejected as invalid
- **GIVEN** the leader created a new code after `LVT-7Q2K`
- **WHEN** a signed-in person enters `LVT-7Q2K`
- **THEN** they are not added and see `Mã mời không đúng. Kiểm tra lại giúp mình nhé.`

#### Scenario: Code entry needs a code and a name
- **GIVEN** the code entry `Vào nhóm`
- **WHEN** `Mã mời` or `Tên hiển thị` is empty
- **THEN** the `Vào nhóm` button is disabled

#### Scenario: Joining without signing in is rejected
- **WHEN** a request to join with a valid code is made without signing in
- **THEN** it is rejected and nobody is added

#### Scenario: One code lets several people join
- **GIVEN** the leader's code `LVT-7Q2K` is within its seven days and no newer code exists
- **WHEN** two people signed in with Google each enter `LVT-7Q2K` with a display name
- **THEN** both become members of the group at level base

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

### Requirement: Sign in with Google
People SHALL sign in to the app with a Google account and with nothing else: the sign-in screen SHALL offer one button, `Đăng nhập bằng Google`, and SHALL NOT offer an email field, an emailed code or a password. A first Google sign-in SHALL create the person's account. A signed-in person SHALL stay signed in when the app is reloaded or reopened, until they sign out.

#### Scenario: Sign-in screen offers only Google
- **GIVEN** a person who is not signed in
- **WHEN** they open the app
- **THEN** they see the sign-in screen with the button `Đăng nhập bằng Google`
- **AND** there is no email field, no code field and no password field

#### Scenario: First Google sign-in shows the code entry
- **GIVEN** a person whose Google account has never signed in to the app
- **WHEN** they sign in with Google
- **THEN** an account is created for them
- **AND** they see the code entry `Vào nhóm` with `Mã mời` and `Tên hiển thị`, and nothing else of the app

#### Scenario: Returning member skips the code entry
- **GIVEN** Leo, who has already joined the group with an invite code, is signed out
- **WHEN** Leo signs in with the same Google account
- **THEN** Leo sees the Lịch screen and the tabs, without the code entry
- **AND** Leo's role and level are unchanged

#### Scenario: Cancelled Google sign-in stays signed out
- **GIVEN** a person on the sign-in screen
- **WHEN** they cancel the Google sign-in or it fails
- **THEN** they are back on the sign-in screen, not signed in
- **AND** a Vietnamese message says the sign-in did not finish

#### Scenario: Reload keeps a member signed in
- **GIVEN** Leo is signed in and is a member
- **WHEN** Leo reloads or reopens the app
- **THEN** Leo sees the Lịch screen without signing in again

### Requirement: Access only for members
A person who is signed in but is not a member of a group SHALL see only the code entry and SHALL NOT read any group data. A person who is not signed in SHALL see only the sign-in screen and SHALL NOT read any group data.

#### Scenario: Signed-in non-member sees only the code entry
- **GIVEN** a person signed in with Google who has not joined a group
- **WHEN** the app opens
- **THEN** they see only the code entry `Vào nhóm`
- **AND** they see no tabs, no Lịch, Tập chung, Nhóm, Tôi or Giao bài screen

#### Scenario: Code entry returns after reload
- **GIVEN** a person signed in with Google who has not joined a group
- **WHEN** they reload or reopen the app
- **THEN** they are still signed in and see the code entry `Vào nhóm` again

#### Scenario: Signed-in non-member reads no group data
- **GIVEN** a person signed in who is not a member of any group
- **WHEN** they read the group's members, workouts, park sessions, challenges or feed
- **THEN** no rows are returned

#### Scenario: Signed-out visitor reads no group data
- **GIVEN** a request made without signing in
- **WHEN** it reads the group's members, workouts, park sessions, challenges or feed
- **THEN** no rows are returned

### Requirement: Sign out
A signed-in member SHALL be able to sign out from the Tôi tab, and a signed-in person on the code entry `Vào nhóm` SHALL be able to sign out from there. After signing out the app SHALL show the sign-in screen, SHALL show no group data, and SHALL require a new Google sign-in to get back in.

#### Scenario: Member signs out from the Tôi tab
- **GIVEN** Leo is signed in and is a member
- **WHEN** Leo signs out from the Tôi tab
- **THEN** Leo sees the sign-in screen with `Đăng nhập bằng Google`
- **AND** no tab and no group data is shown

#### Scenario: Wrong Google account signs out from the code entry
- **GIVEN** a person signed in with a Google account that has not joined a group, on the code entry `Vào nhóm`
- **WHEN** they sign out from the code entry
- **THEN** they see the sign-in screen with `Đăng nhập bằng Google` and can sign in with another Google account

#### Scenario: Reload after sign-out stays signed out
- **GIVEN** Leo has signed out
- **WHEN** Leo reloads the app or goes back in the browser
- **THEN** Leo sees the sign-in screen, not the Lịch screen

#### Scenario: Signed-out session cannot read group data
- **GIVEN** Leo has signed out
- **WHEN** a request is made with Leo's ended session
- **THEN** no group data is returned

### Requirement: Sign-out with unsaved work asks first
When the leader has an unsaved `Bài mới` or `Sửa bài`, signing out SHALL ask first with the existing confirm dialog for unsaved work. Keeping the work SHALL leave the leader signed in with the workout as it was; agreeing SHALL drop it and sign out.

#### Scenario: Sign-out with an unsaved workout asks first
- **GIVEN** Phi Le has an unsaved `Sửa bài` for level mid and opens the Tôi tab
- **WHEN** Phi Le signs out
- **THEN** the existing confirm dialog asks whether to drop the changes (`Bỏ thay đổi?`) before signing out

#### Scenario: Keeping the workout cancels sign-out
- **GIVEN** the sign-out question for Phi Le's unsaved workout is shown
- **WHEN** Phi Le chooses to keep working
- **THEN** Phi Le is still signed in on the Tôi tab
- **AND** opening Giao bài shows the editor with the unsaved workout as it was

#### Scenario: Dropping the workout signs out
- **GIVEN** the sign-out question for Phi Le's unsaved workout is shown
- **WHEN** Phi Le agrees to drop it
- **THEN** Phi Le sees the sign-in screen and the unsaved workout is gone

#### Scenario: Sign-out without unsaved work asks nothing
- **GIVEN** Phi Le has no unsaved workout
- **WHEN** Phi Le signs out from the Tôi tab
- **THEN** nothing is asked and the sign-in screen is shown

### Requirement: Leader signs in with Google
The group's leader SHALL be a Google account. Phi Le's Google account SHALL be made the leader of the existing group once, by hand, after Phi Le signs in with Google for the first time, in the same way the first leader is created today; no account SHALL be linked by email address. The group SHALL keep exactly one leader.

#### Scenario: Leader's Google account becomes the leader
- **GIVEN** Phi Le has signed in with Google once and sees the code entry
- **WHEN** that Google account is made the leader of the existing group in the one-time step
- **THEN** Phi Le signs in with Google and sees the Lịch screen and the Giao bài tab
- **AND** the group has exactly one leader, Phi Le's Google account

#### Scenario: Same email does not link accounts
- **GIVEN** an existing account and a Google account with the same email address
- **WHEN** that Google account signs in for the first time
- **THEN** it is a new account without membership and sees only the code entry
