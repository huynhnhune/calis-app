# Báo cáo: challenge-checkin-grid
Ngày: 2026-12-20 · Nhánh: change/challenge-checkin-grid · Kết quả: ⚠️ còn việc (chưa chạy so khớp giao diện với prototype và kiểm tay M1)

## Người dùng thấy gì thay đổi
- Trong challenge cam kết và challenge chăm chỉ mà mình đã tham gia, mục "Tiến độ của bạn" có một lưới mỗi ngày một ô: đã check-in (nền màu lửa như dải tuần ở tab Tôi), hôm nay (viền lửa), ngày vắng (xám trung tính), ngày chưa tới (chỉ có viền).
- Challenge cam kết: thanh tiến độ và vạch mốc bị bỏ. Thứ tự là nhãn trạng thái, lưới, dòng `x/y ngày cần đạt · còn n ngày`, nút `Check-in hôm nay`.
- Challenge chăm chỉ: lưới, dòng `x/mục tiêu ngày` (challenge cũ chưa có mục tiêu hiện `x ngày đã check-in`), nút check-in. Rời rồi vào lại vẫn giữ dữ liệu cũ, các ngày vắng hiện "không check-in".
- Form tạo challenge chăm chỉ có thêm ô `Mục tiêu (số ngày)`, bắt buộc là số nguyên lớn hơn 0; cơ sở dữ liệu cũng từ chối nếu thiếu.
- Lưới chỉ đọc (không bấm được), chỉ hiện ngày của chính mình, hiện "Đang tải ngày check-in…" khi tải, báo lỗi nhưng vẫn check-in được nếu tải lưới lỗi.
- Bản dùng thử có thêm challenge "Chăm chỉ 30 ngày" cho Đông. Prototype làm giống (seed v13).

## BR (PO): scenario
Spec có 30 scenario. Mỗi scenario có test trùng tên ở ít nhất một tầng; test file: `supabase/tests/challenge-checkin-grid.test.ts` (DB, 17), `apps/web/src/features/community/checkin-grid.test.tsx` (UI, 20), `apps/web/e2e/journeys.spec.ts` (5 journey mới).
| Nhóm scenario | Test | Kết quả |
|---|---|---|
| Ô theo ngày, ngày đã/chưa check-in, hôm nay, khớp số ngày, trước khi tham gia, challenge chưa bắt đầu/đã kết thúc, giờ Việt Nam, check-in cập nhật lưới, sống qua tải lại, chỉ ngày của mình, chưa tham gia, chăm chỉ, vào lại, total, mục tiêu | DB | Đạt 17/17 |
| Thứ tự thẻ, đang tải, lỗi tải, hiện ngay sau khi tham gia, check-in thất bại, bấm ô quá khứ, trưởng nhóm chưa tham gia, dòng tóm tắt, rời challenge, progress, thay thanh tiến độ, form mục tiêu, tạo có mục tiêu, challenge cũ không mục tiêu | UI | Đạt (20 test trong file) |
| Journey: ngày đã/vắng, hôm nay và ngày chưa tới, check-in đánh dấu hôm nay, chỉ ngày của mình, lưới thay thanh tiến độ | e2e | Đạt (e2e 38/38 ở lần tích hợp, cổng riêng 5200/5201) |
Tự động hoá 33 trên 34 mục kiểm. Còn lại là kiểm tay M1: "Today follows Vietnam time" lúc 00:30 giờ Việt Nam. Chưa chạy.
Review spec (SA): 6 mục PO đã sửa, 4 câu bạn đã trả lời (`spec-review.md`).

## EA (SA): quyết định chính
- Trạng thái từng ngày do một hàm SQL `challenge_days` quyết định, để lưới và `commit_progress`/`challenge_ranking` không bao giờ lệch nhau; không tính ở client.
- Lưới tải bằng truy vấn riêng, chỉ khi thẻ mở và đã tham gia.
- Số ngày của challenge chăm chỉ lấy từ `challenge_ranking` (`myCheckins`).
- Kiểm mục tiêu nằm trong `create_challenge`, không dùng ràng buộc bảng (tránh hỏng dữ liệu cũ).
- Ô chỉ đọc là `li`, không phải nút, và được miễn quy tắc 44px (tối thiểu 22px, chữ không dưới 11px); đã ghi vào `docs/ui-spec.md`.
- Seed: thêm challenge chăm chỉ cho Đông chứ không cho Leo, để không đổi tile Tôi của Leo.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 [db] `challenge_days`, mục tiêu | dev-1 | qe-1 | 0 | f0cbc37 | Haiku 5.5 low |
| FB-2 [ui] API, `CheckinGrid`, CSS | dev-2 | qe-2 | 0 | 33f9a72 | Haiku 5.5 low |
| FB-3 [proto] prototype | dev-3 | qe-2 | 1 (nhãn nút khớp BR) | 49ae432 | Haiku 5.5 low |
| FB-4 [ui] lưới trên thẻ cam kết | dev-2 | qe-2 | 0 (có thêm một commit test trước feat) | 837817d | Haiku 5.5 low |
| FB-5 [ui] chăm chỉ và form mục tiêu | dev-1 | qe-2 | 0 | e279807 | Haiku 5.5 low |
| FB-6 [e2e] seed, journey, layout | dev-3 | qe-2 | 0 | 37a3d1c | Haiku 5.5 low |
Ba đợt: w1 FB-1, FB-2, FB-3; w2 FB-4; w3 FB-5, FB-6. Phần giao diện được tách ba vì `Challenges.tsx` và file test dùng chung không được sửa trong cùng một đợt.

## Kiểm thử (QE)
- `npm run check`: exit 0. OKF 35/0; web 155/155; domain 22/22; db 114/114.
- e2e: 38/38 trên cổng riêng 5200/5201 (không gồm `visual-parity`, vì nó cố định cổng 5183 đang bị checkout khác giữ).
- Trải nghiệm (qe-2): 320/360/768/1280px, sáng và tối, đo style tính toán: lưới 10 cột, ô đã check-in nền màu lửa như `.profile-strip`, hôm nay viền lửa, ngày vắng trung tính, không tràn ngang, ô nhập mục tiêu cao 44px; ô chỉ đọc 22px ở 320px (được miễn, đã ghi). 48 ảnh chụp nằm ngoài repo: `/private/tmp/claude-501/s/592200095035/scratchpad/qe2/`.
- Chưa thấy trên màn hình: ô `đã check-in + hôm nay` (`li.done.today`); được journey test phủ.

## Review và merge (TL)
- FB-1: thân `create_challenge` chỉ khác bản cũ đúng biến `tg` và một câu `if` (đã diff). Scenario "Create consistency challenge with a target" đã xanh trên code cũ; thẻ đã ghi.
- FB-3: dev đổi nhãn nút ở prototype thành "Check-in hôm nay" cho khớp app; chấp nhận.
- FB-4: nút check-in của thẻ cam kết giờ nằm trong cổng tiến độ (`c.joined && (commit ? p : consistency)`); hiện không có lỗi vì server luôn trả `progress` cho challenge cam kết đã tham gia.
- FB-6: thẻ ghi sai rằng seed của Core 30 có ô đã check-in cho Đông; đã sửa lời trong thẻ.

## Còn mở / rủi ro
- **Journey e2e lệch spec:** hai test "Checked-in days and missed days" và "Today before check-in and upcoming days" chạy trên "Core 30 ngày" (Đông chưa check-in ngày nào), còn spec nói "Thử thách 23 ngày" (ô 1-12 đã check-in, ô 13 vắng, ô 14 hôm nay). Test DB phủ đúng dữ liệu spec, nhưng e2e chưa thấy ô nào đã check-in. Cần bạn quyết có làm thẻ sửa nhỏ không.
- Prototype dùng cỡ chữ ô 12px cố định, app dùng `var(--fs-caption)`; ghi chú cho lần so khớp.
- Nút check-in nằm trong cổng tiến độ của thẻ cam kết (về lý thuyết, nếu server trả `progress` rỗng thì nút biến mất).
- Challenge chăm chỉ cũ ở production chưa có mục tiêu, nên hiện `x ngày đã check-in` (đã được SA xác nhận).
- Kiểm tay theo thiết kế (M1): mở bản dùng thử từ 00:00 đến 06:59 giờ Việt Nam, xác nhận ô hôm nay là ngày Việt Nam. Người làm: bạn hoặc QE khi có giờ phù hợp. Chưa chạy, bạn chưa chấp nhận.
- Khi mở bản chạy: client cũ đã cache không gửi mục tiêu cho challenge chăm chỉ, nên trưởng nhóm gặp lỗi mới cho đến khi PWA cập nhật.

## Definition of done
- [x] BR đã duyệt; mỗi scenario có test đúng tên (commit test trước commit feat)
- [x] Mọi FB qua QE và được TL merge
- [ ] Tích hợp: `npm run check` xanh (đạt) và e2e xanh (đạt, cổng riêng); màn hình đã chạm kiểm ở 320-1280px sáng/tối và đã mở ảnh (đạt); **chưa ghi nhận M1** nên để trống
- [ ] Prototype đã cập nhật, demo và bản Chakra đã build lại (đạt); **so khớp giao diện `visual:compare` chưa chạy** (cổng 5183 bị checkout khác giữ, không tắt)
- [x] `knowledge/product/overview.md`, `knowledge/log.md` và `docs/ui-spec.md` đã cập nhật
- [x] `report.md` đã viết; change đã lưu trữ
- [ ] Merge vào main, tăng version, tag: chờ bạn quyết

## Cần bạn quyết
- Merge change/challenge-checkin-grid vào main? Push? Tăng version / tag?
- Có làm thẻ sửa nhỏ để journey e2e kiểm đúng "Thử thách 23 ngày" không?
- Khi nào chạy `visual:compare` (cần giải phóng cổng 5183) và kiểm tay M1?
