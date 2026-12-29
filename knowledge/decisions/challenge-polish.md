---
type: "Decision"
title: "Consistency target within the days; duplicate challenge names allowed"
description: "A consistency challenge's target may not exceed its number of days (existing challenges untouched); two challenges may share a name."
status: "stable"
tags: [challenges]
---

# Consistency target within the days; duplicate challenge names allowed

**Context:** change `challenge-polish`. The stakeholder (2026-12-29): "sửa các lỗi nhỏ còn lại đi". He approved these readings on a question card the same day.

**Decision 1, target within the days:** a consistency challenge's target may not be larger than its number of days, start and end included; equal is allowed. It holds on create and on edit when the type, the target, the start or the end changes. "Challenge đã có sẵn không bị thay đổi": an older challenge with a larger target keeps it, and its name, description and reward can still be edited. Texts: form `Mục tiêu không được lớn hơn số ngày của challenge ({n} ngày).`, database `Mục tiêu không được lớn hơn số ngày của challenge.`

**Decision 2, duplicate names:** two challenges may have the same name ("Vẫn cho phép"). No uniqueness check, no work.

**Also approved in the same card:** the commit type reads `Cam kết (ảnh trước/sau)`; `Rời challenge` asks first (`Rời challenge này?`, `Thôi`, `Xác nhận rời`); date fields and long names fit from 320 px.

**Later (change `rep-entry-limit`, 2026-12-29):** one entry (`Ghi`) in a total or progress challenge takes at most 10.000 ("có, thêm giới hạn 10.000 rep mỗi lần ghi"), per entry, not per day; text `Mỗi lần ghi tối đa 10.000 rep.`

Related: [/decisions/challenge-checkin-grid.md](challenge-checkin-grid.md), [/decisions/edit-challenge.md](edit-challenge.md).
