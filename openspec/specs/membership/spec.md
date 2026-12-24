# membership Specification

## Purpose

Defines who belongs to a training group, what role and level each person has, and how new people join safely without manual database work.

## Requirements

### Requirement: One leader per group
Each group SHALL have exactly one member with the role leader; every other member SHALL have the role vice lead or member.

#### Scenario: Group is created with its first leader
- **WHEN** the system is bootstrapped with a group and its first account
- **THEN** that account is the leader of the group

#### Scenario: Joining never creates a second leader
- **WHEN** a person joins the group with a valid invite code
- **THEN** the person's role is member

#### Scenario: Appointing a vice lead keeps one leader
- **WHEN** Phi Le makes Đông the vice lead
- **THEN** the group has exactly one leader, Phi Le, and Đông's role is vice lead

### Requirement: Invite codes
The leader and the vice lead SHALL be able to create an invite code that is valid for seven days, and to see the current one. Creating a new code SHALL invalidate any previous code of the same group. Only the leader and the vice lead SHALL create codes.

#### Scenario: Leader creates a code
- **WHEN** the leader creates an invite code
- **THEN** the code expires seven days later
- **AND** earlier codes of the group no longer work

#### Scenario: A member cannot create codes
- **WHEN** a member who is not the leader tries to create an invite code
- **THEN** the request is rejected

#### Scenario: Vice lead creates an invite code
- **GIVEN** Đông is the vice lead and the group has a code
- **WHEN** Đông creates an invite code
- **THEN** the new code expires seven days later and the earlier code no longer works

#### Scenario: Vice lead sees the current invite code
- **GIVEN** Đông is the vice lead and Phi Le created `LVT-7Q2K` yesterday
- **WHEN** Đông opens `Mời thành viên mới` in Giao bài › `Từng thành viên`
- **THEN** Đông sees `LVT-7Q2K` and its expiry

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
The leader and the vice lead SHALL be able to set any member's level to base, mid or adv. The vice lead SHALL NOT change the leader's level (Q10); the leader still can. Members SHALL NOT change levels.

#### Scenario: Leader changes a level
- **WHEN** the leader sets Đông's level to mid
- **THEN** Đông's level is mid

#### Scenario: Member tries to change a level
- **WHEN** a member tries to change any level, including their own
- **THEN** the change is rejected

#### Scenario: Vice lead changes a level
- **GIVEN** Đông is the vice lead
- **WHEN** Đông sets Leo's level to mid
- **THEN** Leo's level is mid

#### Scenario: Vice lead cannot change the leader's level
- **GIVEN** Đông is the vice lead and Phi Le is at level adv
- **WHEN** Đông sets Phi Le's level to mid
- **THEN** the request is rejected with `Chỉ trưởng nhóm đổi được level và lịch của trưởng nhóm.` and Phi Le stays at level adv

#### Scenario: Leader still changes his own level
- **GIVEN** Đông is the vice lead and Phi Le is at level adv
- **WHEN** Phi Le sets his own level to mid
- **THEN** Phi Le's level is mid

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

### Requirement: Leader appoints the vice lead
The leader SHALL be able to make any member of the group a vice lead, with no limit on how many (Q4), and to return a vice lead to member (Q1). Only the leader SHALL change who is vice lead; a vice lead SHALL NOT appoint or return anyone, themselves included (Q2). Level and training days SHALL stay unchanged. Appointing the leader, the current vice lead or a person outside the group, and returning someone who is not vice lead, SHALL be rejected.

#### Scenario: Leader makes a member the vice lead
- **GIVEN** Đông is a member of Phi Le's group
- **WHEN** Phi Le makes Đông the vice lead
- **THEN** Đông's role is vice lead

#### Scenario: Leader returns the vice lead to member
- **GIVEN** Đông is the vice lead
- **WHEN** Phi Le returns Đông to member
- **THEN** Đông's role is member

#### Scenario: Appointing keeps the level and training days
- **GIVEN** Đông is at level mid and trains Monday, Wednesday and Friday
- **WHEN** Phi Le makes Đông the vice lead and later returns Đông to member
- **THEN** Đông stays at level mid with Monday, Wednesday and Friday

#### Scenario: A member cannot appoint a vice lead
- **WHEN** Leo, a member, tries to make himself or Becky the vice lead
- **THEN** the request is rejected and no role changes

#### Scenario: A vice lead cannot change who is vice lead
- **GIVEN** Đông is the vice lead
- **WHEN** Đông tries to make Leo the vice lead or to return himself to member
- **THEN** the request is rejected and no role changes

#### Scenario: Leader cannot make themselves the vice lead
- **WHEN** Phi Le tries to make himself the vice lead
- **THEN** the request is rejected and Phi Le is still the leader

#### Scenario: Appointing someone outside the group is rejected
- **WHEN** Phi Le tries to make a person of another group, or a person in no group, the vice lead
- **THEN** the request is rejected and no role changes

#### Scenario: Appointing the current vice lead again is rejected
- **GIVEN** Đông is the vice lead
- **WHEN** Phi Le makes Đông the vice lead again
- **THEN** the request is rejected and Đông stays the vice lead

#### Scenario: Returning someone who is not vice lead is rejected
- **GIVEN** Leo is a member
- **WHEN** Phi Le returns Leo to member
- **THEN** the request is rejected and no role changes

#### Scenario: Several vice leads at once
- **GIVEN** Đông is the vice lead
- **WHEN** Phi Le makes Leo the vice lead
- **THEN** Đông and Leo are both vice leads and Phi Le is still the only leader

#### Scenario: Group without a vice lead
- **GIVEN** nobody in the group is vice lead
- **WHEN** Leo, a member, tries to assign a workout
- **THEN** the request is rejected, and Phi Le can still assign it

#### Scenario: Returned vice lead loses the leader's functions
- **GIVEN** Phi Le has returned Đông from vice lead to member
- **WHEN** Đông tries to assign a workout or create an invite code
- **THEN** the request is rejected

### Requirement: Appointing in Từng thành viên
On a member's detail view in Giao bài › `Từng thành viên` the leader SHALL see `Đặt làm vice lead`, or `Thôi vice lead` for the vice lead, applied at once with no confirm and disabled while saving (Q5). The control SHALL NOT show on the leader's own detail, nor to the vice lead. Each vice lead's row SHALL read `Vice lead` after the name.

#### Scenario: Leader appoints from the member detail
- **GIVEN** Phi Le opens Đông, a member, in `Từng thành viên`
- **WHEN** Phi Le taps `Đặt làm vice lead`
- **THEN** Đông is the vice lead, the button reads `Thôi vice lead` and nothing is asked first

#### Scenario: Leader returns the vice lead from the member detail
- **GIVEN** Đông is the vice lead and Phi Le opens Đông in `Từng thành viên`
- **WHEN** Phi Le taps `Thôi vice lead`
- **THEN** Đông is a member and the button reads `Đặt làm vice lead`

#### Scenario: The appoint button is disabled while it saves
- **GIVEN** Phi Le has tapped `Đặt làm vice lead` on Đông
- **WHEN** the change is still saving
- **THEN** the button is disabled

#### Scenario: Leader sees who the vice leads are
- **GIVEN** Đông and Leo are vice leads and Becky is a member
- **WHEN** Phi Le opens `Từng thành viên`
- **THEN** Đông's and Leo's rows read `Vice lead` after the name, and Becky's and Phi Le's do not

#### Scenario: No appoint button on the leader's own detail
- **WHEN** Phi Le opens himself in `Từng thành viên`
- **THEN** there is no `Đặt làm vice lead` and no `Thôi vice lead`

#### Scenario: Vice lead sees no appoint button
- **GIVEN** Đông is the vice lead
- **WHEN** Đông opens Leo, and then himself, in `Từng thành viên`
- **THEN** there is no `Đặt làm vice lead` and no `Thôi vice lead`

#### Scenario: Appointing refused by the database shows the leader-only message
- **GIVEN** Đông is the vice lead
- **WHEN** a request from Đông to make Leo the vice lead reaches the database
- **THEN** it is rejected with the text `Chỉ trưởng nhóm làm được việc này.`

### Requirement: Vice lead cannot hand over the leader role
Handing over the leader role (`hand_over_leader`) SHALL stay a step the owner runs in the database; the vice lead SHALL NOT run it, as the leader and members cannot. Handing it to a vice lead SHALL make that person the leader and the old leader a member; every other vice lead SHALL stay vice lead.

#### Scenario: Vice lead cannot hand over the leader role
- **GIVEN** Đông is the vice lead
- **WHEN** Đông calls the handover to make himself or Leo the leader
- **THEN** the request is rejected and Phi Le is still the leader

#### Scenario: Handover to the vice lead makes them the leader
- **GIVEN** Đông and Becky are vice leads
- **WHEN** the owner hands the leader role to Đông in the database
- **THEN** Đông is the leader, Phi Le is a member and Becky is still a vice lead

#### Scenario: Handover to someone else keeps the vice lead
- **GIVEN** Đông is the vice lead
- **WHEN** the owner hands the leader role to Leo in the database
- **THEN** Leo is the leader, Phi Le is a member and Đông is still the vice lead

### Requirement: Vice lead label
The app SHALL show the vice lead's role as `Vice lead` where it shows the leader's as `Trưởng nhóm` (Q3): on the person's own Tôi tab (`Vice lead · Nhóm {level}`), as the label of the Lịch shortcut to Giao bài, and as `(vice lead)` in the trial member picker. A member SHALL see no role label.

#### Scenario: Vice lead's Tôi tab says Vice lead
- **GIVEN** Đông is the vice lead at level mid
- **WHEN** Đông opens the Tôi tab
- **THEN** it reads `Vice lead · Nhóm Trung cấp` and not `Trưởng nhóm`

#### Scenario: Vice lead's Lịch shortcut says Vice lead
- **GIVEN** Đông is the vice lead
- **WHEN** Đông opens Lịch on today
- **THEN** the shortcut to Giao bài is labelled `Vice lead`, where Phi Le's is labelled `Trưởng nhóm`

#### Scenario: Trial picker marks the vice lead
- **GIVEN** a trial build in which Phi Le has made Đông the vice lead
- **WHEN** the viewer opens the member picker
- **THEN** Đông's option reads `Đông (vice lead)` and Phi Le's `Phi Le (trưởng nhóm)`

#### Scenario: Leader's Tôi tab still says Trưởng nhóm
- **GIVEN** Đông is the vice lead and Phi Le is at level adv
- **WHEN** Phi Le opens the Tôi tab
- **THEN** it reads `Trưởng nhóm · Nhóm Nâng cao`

#### Scenario: Returned vice lead shows no role label
- **GIVEN** Phi Le has returned Đông, at level mid, to member
- **WHEN** Đông opens the Tôi tab after a reload
- **THEN** it reads only `Nhóm Trung cấp`
