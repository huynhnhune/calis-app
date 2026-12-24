## MODIFIED Requirements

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

## ADDED Requirements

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
