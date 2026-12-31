# workout-library Specification

## Purpose

Provides the reusable building blocks the leader uses to plan training: exercises, combos and lessons organised by session section.

## Requirements

### Requirement: Exercises with units
Each exercise SHALL have a name and a unit, either repetitions or seconds.

#### Scenario: Timed exercise
- **WHEN** an exercise is measured in seconds, such as Plank
- **THEN** doses are shown as sets × seconds, for example 3 × 45s

### Requirement: Combos
The leader SHALL be able to create a combo with a unique code and one or more exercises with repetitions per round. Assigning a combo SHALL use a number of rounds.

#### Scenario: 5md
- **GIVEN** combo 5md is 5 pull-ups and 10 push-ups
- **WHEN** it is assigned for 10 rounds
- **THEN** the totals are 50 pull-ups and 100 push-ups

#### Scenario: Duplicate code
- **WHEN** the leader creates a combo with a code that already exists in the group
- **THEN** the request is rejected

### Requirement: Lessons in five sections
The leader SHALL be able to create, edit, duplicate and delete lessons. Every lesson item SHALL belong to one section: warm-up, skill, main, accessory or cool-down, and SHALL be shown in that order.

#### Scenario: Items are ordered by section
- **WHEN** a lesson is saved with a cool-down item before a warm-up item
- **THEN** the lesson lists warm-up items first and cool-down items last

### Requirement: Library is managed by the leader and the vice lead
Only the leader and the vice lead SHALL create or change combos and lessons (`save_combo`, `delete_combo`, `save_lesson`, `duplicate_lesson`, `delete_lesson`), with the same rules; members SHALL read them.

#### Scenario: Member edits a lesson
- **WHEN** a member tries to change a lesson
- **THEN** the change is rejected

#### Scenario: Vice lead manages lessons and combos
- **GIVEN** Đông is the vice lead
- **WHEN** Đông creates a combo, creates a lesson, duplicates it and deletes the copy
- **THEN** the combo and the first lesson exist and the copy is gone

#### Scenario: Vice lead cannot reuse a combo code
- **GIVEN** Đông is the vice lead and the group has combo 5md
- **WHEN** Đông creates another combo with the code 5md
- **THEN** the request is rejected, as for the leader

### Requirement: Chin-up, Kettlebell swing, Squat jump and Sit-up are in the exercise list
The exercise list SHALL include `Chin-up`, `Kettlebell swing`, `Squat jump` and `Sit-up`, each counted in repetitions and with no weight. Workouts, lessons, combos, challenges and logs that already use other exercises SHALL stay unchanged.

#### Scenario: Leader finds the four new exercises in the workout editor
- **WHEN** Phi Le opens the exercise select of a row in `Bài mới`
- **THEN** it lists `Chin-up`, `Kettlebell swing`, `Squat jump` and `Sit-up`, each with the unit `rep`
