---
type: "Decision"
title: "Every member may download any group photo"
description: "A Tải về button in the enlarged view of album and session photos saves the stored 1600 px JPEG; challenge photos and the group cover get none."
status: "stable"
tags: [photos, community, privacy]
---

# Download a group photo

**Context:** change `photo-download`. The stakeholder (2026-12-30): "Tạo thêm nút tải về cho ảnh được up lên album của nhóm".

**Decision (approved 2026-12-31, "duyệt nút \"Tải về\"", with the three recommended options):**
- The enlarged view `Ảnh phóng to` of an album or session photo shows `Tải về` to every member of the group, whoever posted the photo. Storage already lets every member read the group's photos ([/decisions/photo-storage.md](photo-storage.md)), so no database change.
- The file is the stored JPEG, longest side at most 1600 px: the camera original is never uploaded.
- One photo at a time. `Tải về` is never in the danger colour and never deletes.
- Commitment-challenge photos never get `Tải về`; they stay private to the owner, the leader and vice leads ([/decisions/privacy.md](privacy.md)).

**Answers (2026-12-31):**
- Q1 (a): the view says once, in small muted text, `Ảnh tải về là bản đã thu nhỏ, cạnh dài tối đa 1600 px.`
- Q2 (a): the group cover view gets no `Tải về`.
- Q3 (a): the iOS app gets the button in the next iPhone build, with a Photos permission text (proposed `Lưu ảnh của nhóm vào thư viện Ảnh.`). Build 0.5.2 (2) is waiting for Beta App Review and build 3 is uploaded without the button, so it comes in the build after those.
