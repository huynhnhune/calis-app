## Context

All rules exist in the database (`openspec/specs/workout-library`, `park-sessions`, `training-calendar`, `profile`). This change is mostly interface work.

## Decisions

- The leader screen ("Giao bài") gets three sections: Assign, Library, Members — the same structure the leader approved in the prototype.
- Schedule settings live in the park sessions tab, next to the sessions they affect.
- Member detail reads only through functions that already apply privacy (`body_summary`) and the leader check (`attendance`, `member_skips`).

## Risks / Trade-offs

- A lesson edit does not change assignments already made from it; this matches the history rule (assignments are copies).
