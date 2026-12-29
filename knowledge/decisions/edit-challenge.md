---
type: "Decision"
title: "Editing and deleting challenges"
description: "What the leader and the vice lead may change in a challenge before the start, while it runs and after it ends, when it may be deleted, and cancelling a running one without penalty."
status: "stable"
tags: [challenges, permissions]
---

# Editing, deleting and cancelling challenges

**Context:** change `edit-challenge`. The stakeholder (2026-12-29): "ủa, tạo challenge mà không có edit challenge hả". Until now a challenge could only be created.

**Stakeholder choices (2026-12-29, relayed by the manager session):**
- Scope "Sửa + xoá trước": edit and delete before the start; while running, only the name, description and reward. Its "Chưa dừng sớm được" is replaced by the next answer.
- Cancelling: ""Huỷ challenge", giữ lại dữ liệu và không tính phạt" (typed by the stakeholder, 2026-12-29). A running challenge can be cancelled; its participants, check-ins, logged values and photos stay; nobody is penalised.
- End day of a running challenge: "Không cho đổi".
- Told with those choices: the leader and the vice lead have this right; before the start, once someone has joined, the type is locked; an ended challenge is fully locked.

**Rule (approved at GATE 1, 2026-12-29, "Duyệt"):**

| State (Vietnam day, `app_today()`) | Edit | Delete |
|---|---|---|
| Upcoming: today before the start day | Every field, create-form checks; type locked once someone has joined; new start day today or later (Q5) | Yes, after a confirmation naming how many lose their registration |
| Running: start day to end day | Name, description, reward only | No; cancel instead (`Hủy challenge`) |
| Ended: after the end day | No | No |
| Cancelled (any day after the cancel) | No | No |

- Members may do neither. The database enforces every rule at save time, not only the form (proposed default).
- A cancelled challenge (proposed defaults): frozen (no join, check-in, logged value, leaving, after photo, edit, delete, second cancel), text `Challenge đã hủy nên không thay đổi được nữa.`; listed in `Đã kết thúc (n)` with `Đã hủy`; page says `Dữ liệu được giữ lại, không ai bị phạt.`; no penalty after the original end day; an older app shows `Challenge chưa bắt đầu hoặc đã kết thúc.` when refused. Undoing a cancel is out of scope; the confirmation says `Không hoàn tác được.`

**Questions and answers (GATE 1, 2026-12-29):**

| Q | Question | Recommended | Other options |
|---|---|---|---|
| Q2: (a) | Before photos of a deleted commit challenge | Keep the photo, shown on no screen, still readable by the leader and the vice lead through storage | Delete it with the challenge; delete the record only |
| Q3: (b), not the recommended one | Two editors at once | The save sends only changed fields; last save wins per field, no warning | **Chosen: refuse the later save** ("Từ chối người lưu sau") with `Challenge vừa được người khác sửa. Mở lại để xem bản mới.`; overwrite every field |
| Q-C1: (a) | Grid cells after the cancel day | `không check-in`, as on an ended challenge | Grid stops at the cancel day; a new `đã hủy` cell state |

**Proposed defaults, all accepted at GATE 1:**
- Q1: editing, deleting or cancelling notifies nobody and posts nothing to the feed.
- Q4: unsaved edits are dropped on `Hủy`, back, another tab or reload, like the create form.
- Q5: a new start day may not be before today; today starts the challenge at once.
- Q6: "joined" means joined now (the `x tham gia` number).
- Q7: the new Vietnamese texts, including `Challenge cần có tên.`
- Q8: a cancelled commit challenge takes no after photo.
- A participant who reached the minimum before the cancel sees only `Đã hủy`; ranking percentages stop at the cancel day; the cancel day and the canceller are stored.
- Q9: before the start, with people joined, everything but the type may change, and nobody is told.
- An iPhone build installed before this change shows a cancelled challenge from its dates (keeps `Check-in hôm nay`, refused by the database; after the end day may show `Chưa đạt. Hình phạt: …`): accepted until a new build; the web app and new builds never show a penalty for a cancelled challenge.

- After GATE 1 (follows from Q3): delete and cancel do not check for edits since the page loaded; joins, leaves and check-ins do not count as edits.

Related: [/decisions/commit-challenge.md](commit-challenge.md), [/decisions/challenge-checkin-grid.md](challenge-checkin-grid.md), [/decisions/vice-lead.md](vice-lead.md), [/decisions/privacy.md](privacy.md).
