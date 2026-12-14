# Báo cáo: simplify-workout-assignment
Ngày: 2026-12-14 · Nhánh: change/simplify-workout-assignment · Kết quả: ⚠️ còn việc (còn 3 rủi ro mở, xem bên dưới; chưa merge vào main)

## Người dùng thấy gì thay đổi
- Bài mới mở ra **trống**: một dòng "Chọn bài…", không có ghi chú, không có dòng "Đang dùng …". Anh Phi Lê tự chọn bài tập, hoặc chép từ một giáo án hoặc bài đã giao. Nút "Giao bài" tắt và dòng lý do "Chọn ít nhất một bài." nằm bên dưới.
- Sau khi chép, editor nói rõ đang dùng gì ("Đang dùng bài của Nhóm Trung cấp · T5, 26/11, sửa nếu cần."). "Giao bài này" trên giáo án vẫn giữ giáo án đó.
- Bấm "Hủy" khi còn thay đổi chưa lưu thì hỏi trước ("Bỏ bài đang soạn?" hoặc "Bỏ thay đổi?"). Bài chưa đụng tới thì đóng luôn.
- Chép đè lên dòng hoặc ghi chú đã sửa tay thì hỏi "Chép đè bài đang soạn?". Chép đè lên bản chép trước hoặc bài chưa sửa thì không hỏi.
- Mỗi dòng bài tập ghi rõ đơn vị: "hiệp" và "rep", "hiệp" và "giây", hoặc chỉ "vòng" cho combo. Đơn vị đổi ngay khi đổi bài tập.
- Số sai (không phải số nguyên lớn hơn 0) được tô viền đỏ đúng dòng đó, và lý do dưới nút nêu tên bài ("Plank ở dòng 2: số giây phải là số nguyên lớn hơn 0.").
- Có nút ↑ ↓ để đổi thứ tự dòng. Dòng đầu không lên được, dòng cuối không xuống được. Thứ tự đang thấy là thứ tự giao, và đổi thứ tự tính là thay đổi chưa lưu.
- Trong "Giao cho", nhóm không ai tập hôm đó hiện "· nghỉ" ngay từ đầu. Lý do "… nghỉ vào ngày đã chọn" hiện trước cả khi chưa chọn bài.
- Bấm vào tên ngày trong kế hoạch chỉ xem ngày đó, không mở editor (code vốn đã vậy; nay có test riêng).
- Không đổi: cơ sở dữ liệu, API, thông báo, những gì thành viên thấy.

## BR (PO): scenario
25 scenario, tất cả có test hoặc dòng `// spec:` mang đúng tên (qe-1 kiểm tra ở bước tích hợp).

| Scenario | Test | Kết quả |
|---|---|---|
| Whole level rests | supabase/tests (cũ, không đổi) | ✅ |
| The editor says the target rests | assign.test.tsx | ✅ |
| Personal workout for a member who rests today | assign.test.tsx | ✅ |
| A resting level is marked before it is picked | assign.test.tsx | ✅ |
| Looking at a day | assign.test.tsx (đổi tên ở FB-5) | ✅ |
| Tapping a day in the plan | assign.test.tsx | ✅ |
| The day's targets | assign.test.tsx (đổi tên ở FB-5) | ✅ |
| Everyone rests | assign.test.tsx (đổi tên ở FB-5) | ✅ |
| A level's new workout starts empty | assign.test.tsx, e2e journeys | ✅ |
| A personal new workout starts empty | assign.test.tsx | ✅ |
| Copying says where it came from | assign.test.tsx, e2e journeys | ✅ |
| A lesson chosen in the library | assign.test.tsx | ✅ |
| An empty workout cannot be assigned | assign.test.tsx, e2e journeys | ✅ |
| Closing a new workout not assigned | assign.test.tsx | ✅ |
| Closing changes not saved | assign.test.tsx | ✅ |
| Closing an untouched workout | assign.test.tsx | ✅ |
| Copying over rows changed by hand | assign.test.tsx | ✅ |
| Copying over an earlier copy | assign.test.tsx | ✅ |
| A row counted in reps | assign.test.tsx, rows.test.ts | ✅ |
| A timed row | assign.test.tsx, rows.test.ts | ✅ |
| A combo row | assign.test.tsx, rows.test.ts | ✅ |
| A wrong number is pointed at | assign.test.tsx, rows.test.ts | ✅ |
| Moving a row up | assign.test.tsx, rows.test.ts | ✅ |
| The ends of the list | assign.test.tsx, rows.test.ts | ✅ |
| A moved row is an unsaved change | assign.test.tsx | ✅ |

Yêu cầu cũ "A new workout starts from the last one" đã bị gỡ theo quyết định của anh (2026-12-14); các scenario "A level's last workout", "A personal workout", "Nothing to start from" được thay bằng nhóm "A new workout starts empty".

## EA (SA): quyết định chính
- Chỉ đổi phía client: không migration, không đổi `assign_workout` hay `normalise_items`.
- Bài mới = một dòng trống (không phải không dòng nào); nút chép vẫn là select cũ, canh bằng `base` (ảnh chụp dòng và ghi chú lúc mở hoặc lúc chép lần cuối) để biết "đã sửa tay".
- Một `pending` có ba loại (`open`, `close`, `copy`) dùng chung hộp thoại hiện có.
- Mục (section) của một dòng gắn với vị trí, không đi theo dòng khi di chuyển, để thứ tự hiển thị luôn bằng thứ tự lưu.
- ↑ ↓ là ký tự chữ như "×", không thêm icon mới (tránh phải đồng bộ icon sang prototype).
- Thứ tự lý do chặn nút: ngày, rồi bài, rồi số.
- Helper thuần (đơn vị, kiểm tra số, di chuyển dòng) nằm trong `packages/domain/src/rows.ts` để app iOS dùng lại sau này.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 Helper dòng bài (domain) | dev-1 | qe-1 | 0 | 905fed4 | Haiku 5.5 low |
| FB-2 Editor (trống, hỏi trước, đơn vị, di chuyển) | dev-3 | qe-2 | 0 | fad6906 | Haiku 5.5 low |
| FB-3 e2e journeys và layout | dev-1 | qe-2 | 0 (chỉ một commit test, đúng thẻ) | 055270b | Haiku 5.5 low |
| FB-4 Prototype (+ demo, Chakra) | dev-2 | qe-2 | 1 lần sửa thẻ (không có test commit) | 720566a | Haiku 5.5 low |
| FB-5 Đổi tên 3 test theo scenario (vòng sửa 1) | dev-1 | qe-1 | 0 | 4c3d33d | Haiku 5.5 low |
| FB-6 Placeholder select chép (vòng sửa 1) | dev-2 | qe-2 | 1 lần sửa thẻ (selector sai) | 497ce7d | Haiku 5.5 low |

Tập hợp sóng: sóng 1 FB-1 và FB-4; sóng 2 FB-2; sóng 3 FB-3; sóng 4 (sửa sau tích hợp) FB-5 và FB-6.

## Kiểm thử (QE)
- npm run check: exit 0. Web 116/116, domain 31/31, database 89/89, specs 11/11 (12 before archiving), type check xanh. (Chạy lại lần cuối trên nhánh sau khi lưu trữ, xem commit đóng.)
- e2e: 30/30 (`--workers=1`), kể cả hành trình giao bài từ kế hoạch tuần.
- Màn hình: kiểm tra 320, 360, 768, 1280px, sáng và tối, không tràn ngang, không lỗi console; qe-2 đã mở ảnh. `visual:compare` exit 0; form giao bài lệch 8,7% (sáng), đúng dự kiến vì dữ liệu mẫu.

## Review và merge (TL)
- FB-4: thẻ thiếu quy tắc kiểm thử cho prototype (không có file test). Đã bổ sung mục "Test rule": một commit `feat` rồi một commit `chore` build lại, lần chạy parity trong sóng 1 chỉ để tham khảo.
- FB-6: selector CSS trong thẻ (`.assign-form .field > select`) không khớp DOM thật vì `Select.tsx` bọc select trong `NativeSelect.Root`. Dev-2 đo và dừng đúng; thẻ sửa thành `.assign-form label.field select`. Cùng lỗi đó nằm ở rule `min-width: 0` dòng ~212 của `app.css` (chưa sửa).
- Tích hợp bắt được 3 scenario thiếu test mang đúng tên (FB-5) và placeholder bị cắt ở 320px (FB-6).
- FB-2: đã đọc từng dòng test bị xóa trong 19 test viết lại; không có assertion nào yếu đi (mỗi dòng bị xóa là hành vi điền sẵn cũ, đã thay bằng assertion chặt hơn hoặc bằng nhau).

## Còn mở / rủi ro
- a. Ô chọn ngày (NGÀY) là 7 cột: rộng 23px ở 320/360px, 42px ở 768px trở lên. Quy tắc trong `docs/ui-spec.md` §3 là cao ít nhất 44px (đã đạt: `min-height: 44px`). Muốn rộng 44px phải đổi bố cục (ví dụ 4 + 3 hàng hoặc cuộn ngang). Anh quyết. Đã có từ trước thay đổi này.
- b. Ô "số giây" của "Giãn cơ toàn thân" cắt "300" thành "30" ở 320 và 768px. Đã kiểm tra: số 300 cần 30px chữ, ô hiện có 26px nội dung (ô 44px); trước đây trên `main` ô là 46px, nội dung 28px, cũng cắt (đo bằng cách ép ô 46px trong cùng trang). Vậy **đã có từ trước, nhưng xấu hơn 2px** do thay đổi này (46px → 44px). Hướng sửa nhỏ: ô số 48px kèm `padding-inline: 4px`, cần kiểm tra lại dòng 2 ở 320px (hiện vừa đúng 264px). Chưa làm.
- c. Tiêu đề app có thể thiếu lề trái ở 320/768px (qe-2 chưa kiểm chứng). Đã kiểm tra: `app.css` và header không đổi so với `main`; đo `.brand b` có x = 16px ở 320px và 160px ở 768px (cột giữa), nghĩa là có lề. Không tái hiện; coi như không có lỗi.
- d. Prototype: nút ↓ xuống dòng ở 375px (đã chấp nhận ở FB-4); "· nghỉ" trong prototype chỉ được đọc code, không chạy được vì dữ liệu mẫu không có nhóm nào nghỉ.
- e. Lệch ảnh lịch 12–13% (calendar-details, tối 12%) không thuộc thay đổi này; đã có từ trước, nằm trong khoảng 1–12% ghi ở `docs/lessons-learned.md` (trên 12% một chút).
- f. Rule CSS chết `.assign-form .field > select` (khoảng dòng 212 của `app.css`): ứng viên dọn dẹp, chưa đổi.

## Cần bạn quyết
- Merge change/simplify-workout-assignment vào main? Push? Tăng version / tag (hiện 0.5.1)?
- Có muốn đổi bố cục ô chọn ngày để rộng 44px ở 320px không (rủi ro a)?
- Có muốn sửa ô số giây rộng 48px (rủi ro b) trong một thay đổi nhỏ không?
