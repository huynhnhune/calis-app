---
type: "Glossary"
title: "Glossary"
description: "Vietnamese interface terms and the English names used in code and specs."
status: "stable"
tags: [domain, language]
---

# Glossary

| UI term (vi) | Code / spec term | Meaning |
|---|---|---|
| Trưởng nhóm | leader | The member who plans training (Phi Le) |
| Thành viên | member | Any person in the group |
| Nhóm level: Nền tảng / Trung cấp / Nâng cao | level: `base` / `mid` / `adv` | Training level used to target assignments |
| Ngày tập | training days | Weekdays a member trains; others are planned rest |
| Tập mỗi ngày | daily trainer | A member whose training days are all seven days; only they have a streak |
| Chuỗi | streak | Consecutive completed days for a daily trainer |
| Buổi tập chung | park session | A group session at the home park; fixed Tue/Thu 18:00 by default |
| Buổi thêm | extra session | A one-off park session added by the leader |
| Tập ở công viên / Tự tập / Nghỉ | mode `park` / `self` / `rest` | How a member trains on a given day |
| Giáo án | lesson | A reusable workout split into five sections |
| Combo | combo | A named round of exercises, e.g. `5md` = 5 pull-ups + 10 push-ups, done for N rounds |
| Giao bài | assignment | A workout for a level or a person on a date |
| Bài mới / Sửa bài | workout editor | The leader's editor for a new workout or an assigned one; opened from a plan cell, `Sửa`, the day's select, a lesson or a member |
| Bỏ qua | skip | Not doing one exercise, always with a reason |
| Hoàn thành | complete | Finishing the day's workout; snapshots it |
| Nhắc | poke | A nudge to someone who has not confirmed today |
| Challenge tích lũy / tiến bộ / kiên trì / cam kết | challenge type `total` / `progress` / `consistency` / `commit` | See [/decisions/commit-challenge.md](../decisions/commit-challenge.md) |
| Lưới check-in | check-in grid | One cell per day of a commit or consistency challenge, each in one state: `đã check-in`, `không check-in`, `hôm nay, chưa check-in`, `hôm nay, đã check-in`, `chưa tới` (change `challenge-checkin-grid`) |
| Mục tiêu (số ngày) | consistency target | The number of check-in days a consistency challenge aims for; required when creating one (change `challenge-checkin-grid`) |
| Mã mời | invite code | Seven-day code for joining the group |
| Đăng nhập bằng Google | Google sign-in | The only way to sign in (change `google-sign-in`) |
| Vào nhóm | code entry / join | The screen where a signed-in non-member enters `Mã mời` and `Tên hiển thị` |
| Đăng xuất | sign out | Ends the session and returns to the sign-in screen |

Metric names stay English in the UI: Body Weight, Waist, Max Pull-ups, Max Push-ups, Max Dips, Plank, Dead Hang, Chest, Arm, Resting HR, Waist-to-Height, Strength Score.
