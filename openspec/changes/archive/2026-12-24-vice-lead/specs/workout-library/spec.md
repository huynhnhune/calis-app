## RENAMED Requirements

- FROM: `### Requirement: Library is leader-managed`
- TO: `### Requirement: Library is managed by the leader and the vice lead`

## MODIFIED Requirements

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
