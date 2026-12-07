# app-shell Specification

## Purpose

The frame around every screen: the tabs, the phone layout rules from the UI spec, and the trial mode that runs the real database rules in the browser without a server.

## Requirements

### Requirement: Navigation
The app SHALL have four tabs, Lịch, Tập chung, Nhóm and Tôi, opening on Lịch. The leader SHALL also see Giao bài, marked with a dot while some coming day has no workout assigned.

#### Scenario: Member tabs
- **WHEN** Leo opens the app
- **THEN** Leo sees the tabs Lịch, Tập chung, Nhóm and Tôi, and the Lịch screen

#### Scenario: Leader tab
- **WHEN** Phi Le opens the app
- **THEN** Phi Le also sees the Giao bài tab

### Requirement: Mobile layout
On screens from 360px wide every tab SHALL fit the width without sideways scrolling, every control SHALL be at least 44px tall, and no text SHALL be smaller than 11px.

#### Scenario: Narrow phone
- **GIVEN** a 360px wide screen
- **WHEN** each tab is opened
- **THEN** nothing scrolls sideways, every control is at least 44px tall and no text is under 11px

### Requirement: Trial mode
A trial build SHALL run the production database rules inside the browser with a sample group, without a server or accounts, and SHALL let the viewer switch between members.

#### Scenario: Try without a server
- **GIVEN** a trial build
- **WHEN** it opens
- **THEN** it shows the sample group's calendar signed in as a member, and the header's member picker switches to another member
