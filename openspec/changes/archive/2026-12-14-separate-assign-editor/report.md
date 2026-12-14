# Báo cáo: separate-assign-editor
Ngày: 2026-12-14 · Nhánh: change/separate-assign-editor · Kết quả: ⚠️ còn việc (còn 4 rủi ro mở và chưa merge vào main, xem bên dưới)

## Người dùng thấy gì thay đổi
- "Bài mới" và "Sửa bài" là **một màn hình riêng**, thay thế màn Giao bài. Mở từ ô trong kế hoạch (✓ hoặc +), từ "Sửa" của một bài trong ngày, từ "+ Giao bài cho…", từ "Giao bài này" trong Thư viện, hoặc từ "Giao bài riêng" ở hồ sơ thành viên.
- Khi editor mở, kế hoạch, thẻ ngày, "← Lịch", tiêu đề "Giao bài" và dải tab "Giao bài · Thư viện · Thành viên" đều ẩn. Thanh điều hướng dưới cùng vẫn còn. Bấm vào ngày T6 18 chỉ xem ngày đó, không thấy "Bài mới" hay "Sửa bài" ở dưới nữa.
- Nút quay lại ở đầu màn hình ghi rõ về đâu: "← Giao bài", "← Giáo án" hoặc "← tên thành viên". Có thay đổi chưa lưu thì hỏi "Bỏ bài đang soạn?" hoặc "Bỏ thay đổi?"; chưa đụng gì thì quay lại luôn. Nút "Hủy" đã bỏ.
- "Giao bài", "Giao bài cho n ngày", "Lưu thay đổi" và "Xác nhận xóa" đều quay về màn Giao bài, ở ngày đầu tiên của bài, kèm dòng "Đã giao bài cho …", "Đã lưu bài của …" hoặc "Đã xóa bài.". Giao lỗi thì editor ở lại với bài đang soạn và lý do.
- Rời editor bằng thanh điều hướng dưới (ví dụ sang Lịch) vẫn giữ bài đang soạn đến khi tải lại trang; quay lại Giao bài thì editor hiện lại.
- Nút ↑ ↓ đổi thứ tự dòng bài tập đã **bị bỏ** theo ý anh. Các dòng giữ thứ tự thêm vào hoặc chép về. Đơn vị cạnh số (hiệp, rep, giây, vòng) vẫn còn.
- Không đổi: cơ sở dữ liệu, API, thông báo, những gì thành viên thấy.

## BR (PO): scenario
35 scenario, tất cả có test mang đúng tên trong `it()` (qe-1 kiểm tra ở bước tích hợp). Nhóm theo yêu cầu:

| Yêu cầu | Scenario | Test | Kết quả |
|---|---|---|---|
| Editor là một màn hình riêng | A plan cell opens the editor screen · A day's edit… · The day's select… · A lesson opens… · A member opens… | assign.test.tsx | ✅ |
| Giao xong quay về Giao bài | Assigning goes back to the day · Saving goes back to the day · A lesson assigned goes back to Giao bài · Assigning beyond the plan's week · A failed assign stays in the editor | assign.test.tsx; e2e journey kế hoạch tuần | ✅ |
| Quay lại từ editor | Back to the day looked at · Back to the library · Back to the member | assign.test.tsx | ✅ |
| Bài đang soạn sống qua màn khác | Another screen · A link from Lịch · The day looked at stays · Days that passed · Reloading drops the workout | assign.test.tsx; e2e journey "a half-written workout waits while the leader looks at the calendar" | ✅ |
| Mỗi bài trong ngày mở được để sửa | Every workout has its edit · A level's workout · A personal workout · Assigned by mistake | assign.test.tsx | ✅ |
| Editor chỉ mở khi chọn bài | Looking at a day · Tapping a day in the plan · The day's targets · Everyone rests | assign.test.tsx | ✅ |
| Xóa bài | Deleting asks first · Nothing to delete · A personal workout deleted · Someone else deletes | assign.test.tsx (hai scenario đầu); supabase/tests/workouts.test.ts (hai scenario sau) | ✅ |
| Đóng hoặc chép đè khi còn bài chưa lưu thì hỏi | Closing a new workout not assigned · Closing changes not saved · Closing an untouched workout · Copying over rows changed by hand · Copying over an earlier copy | assign.test.tsx | ✅ |

### Scenario bị gỡ và lý do
- "Exercise rows can be moved" (Moving a row up, The ends of the list, A moved row is an unsaved change): anh yêu cầu bỏ nút ↑ ↓ ("tôi thấy nút này không cần thiết, bỏ đi"), đảo lại điều anh đã duyệt sáng cùng ngày.
- "Dropping unsaved work asks first" (Changes not saved, A new workout not assigned, A lesson from the library, The same member again, No changes): khi editor là màn riêng thì không còn ô, ngày, giáo án hay thành viên nào bấm được, nên không thể mở bài khác đè lên bài đang soạn. Câu hỏi chuyển sang nút quay lại.
- "Unsaved work is kept" (Another day): không thể xem ngày khác khi đang ở editor. Phần còn lại được đặt lại tên thành "Unsaved work survives another screen".
- "Each workout of the day can be edited" (Another workout is being written, The workout already open): thẻ ngày và editor không còn trên cùng một màn. Phần còn lại thành "Each workout of the day opens for editing".

## EA (SA): quyết định chính
- Editor trả về thay cho kế hoạch (`AssignPanel` trả editor hoặc kế hoạch, không bao giờ cả hai); `AssignScreen` ẩn tiêu đề và dải tab khi editor mở.
- `ReturnTo` (`assign` | `library` | `member`) ghi nơi editor được mở, lưu cùng bản nháp (`kept`) để sống qua đổi tab.
- `leave()` ghi `kept` với bản nháp rỗng **trước khi** gọi `onBack`, vì quay về Thư viện hoặc Thành viên làm `AssignPanel` biến mất mà không kịp ghi lại; nếu không bản nháp đã bỏ sẽ hiện lại.
- Mở giáo án từ Thư viện không kiểm tra bài chưa lưu: thật sự không thể xảy ra, vì dải tab ẩn khi editor mở và `leave()` đã xóa bản nháp.
- Xóa `canMoveRow` và `moveRow` khỏi `packages/domain` (không còn nơi dùng).

### Quyết định của anh và PO
- Q1 (anh trả lời): rời bằng thanh điều hướng dưới thì giữ bản nháp đến khi tải lại trang; không hỏi gì.
- Q2 (anh trả lời): nút quay lại về nơi mở editor; giao, lưu, xóa luôn về Giao bài, đúng ngày của bài.
- Q3: bỏ nút "Hủy", chỉ giữ nút quay lại ở đầu ("nói một lần mỗi màn hình"). **Anh chưa được hỏi**; đây là khuyến nghị của PO, SA nhận. Nếu anh muốn giữ "Hủy" thì cần thêm một thay đổi nhỏ.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 Editor là màn riêng (assign, members, css, tests) | dev-1 | qe-2 | 1 (thêm 3 test scenario còn thiếu) | b12c341 | Haiku 5.5 low |
| FB-2 Xóa helper di chuyển dòng (domain) | dev-3 | qe-1 | 0 | 6b216e2 | Haiku 5.5 low |
| FB-3 e2e journeys và layout | dev-1 | qe-2 | 0 (thẻ sửa một lần: journey phải chờ editor hiện lại, không phải thẻ ngày) | 30cf362 | Haiku 5.5 low |
| FB-4 Prototype (+ demo) | dev-2 | qe-2 | 0 | bcba948 | Haiku 5.5 low |

Sóng 1: FB-1, FB-4. Sóng 2: FB-2, FB-3.

## Kiểm thử (QE)
- npm run check: exit 0. Web 119/119, domain 22/22, database 89/89, specs 12/12 (11 sau khi lưu trữ), knowledge 32/0.
- e2e: 31/31 với `--workers=1` (gồm hành trình giao bài từ kế hoạch tuần và hành trình "a half-written workout waits while the leader looks at the calendar"). `visual:compare` exit 0.
- Màn hình: 16 ảnh ở 320, 360, 768, 1280px, sáng và tối: không tràn ngang, không chữ dưới 11px, không phần tử bấm nào dưới 44px trong editor, không lỗi console.
- Prototype: qe-2 không chạy được kiểm tra trình duyệt (vai trò không có công cụ ghi file); người điều phối chạy script có sẵn của dev-2 ở 360px: editor đứng một mình, quay lại hỏi đúng lúc, giáo án và thành viên đi và về đúng nơi, không lỗi.

## Review và merge (TL)
- FB-1: dev-1 hỏi hai điểm ngoài thẻ. (1) Mở giáo án từ Thư viện không hỏi: đã xác nhận trong code là không thể xảy ra (dải tab ẩn, `leave()` xóa bản nháp) và ghi vào thẻ. (2) Bước "← Giáo án rồi tab Giao bài" bấm không được vì dải tab ẩn khi danh sách giáo án mở: thẻ sửa thành nút "← Giao bài" của thư viện rồi mới đến tab.
- FB-1: định dạng ngày trong dòng trạng thái là "T2, 07/12." (có số 0), thẻ ghi "7/12" sai; đã sửa thẻ và design.
- FB-1: QE tích hợp bắt thiếu 3 test mang đúng tên scenario; dev-1 thêm ở vòng sửa 0186056.
- FB-3: dev-1 tưởng thanh điều hướng dưới không rời được editor. Thực ra rời được và bản nháp được giữ; assertion cũ chờ thẻ ngày "Hôm nay", nhưng nay editor hiện lại. Đã sửa thẻ và test, không sửa code.
- Tôi đã đọc từng dòng `it(...)` bị xóa của assign.test.tsx: tất cả thuộc nhóm đổi tên, viết lại hoặc scenario đã gỡ.

## Còn mở / rủi ro
- Ô chọn ngày (NGÀY) là 7 cột: rộng 23px ở 320/360px, 42px ở 768px trở lên. Quy tắc `docs/ui-spec.md` §3 là cao ít nhất 44px (đã đạt). Muốn rộng 44px phải đổi bố cục (ví dụ 4 + 3 hàng hoặc cuộn ngang). Anh quyết. Không đổi so với trước thay đổi này.
- Ô "số giây" của "Giãn cơ toàn thân" cắt "300" thành "30" (ô 44px, chữ cần 30px; trước thay đổi trước đó là 46px cũng cắt). Vẫn còn trên main: `.assign-nums input` vẫn 44px. Hướng sửa nhỏ: ô 48px kèm `padding-inline: 4px` và kiểm tra lại dòng 2 ở 320px.
- Placeholder của ô chọn "Chép từ giáo án hoặc bài đã giao" bị cắt ở 320px: đã nhận ở 360px (FB-6 của thay đổi trước); ở 320px DOM có "…" nhưng select gốc cắt chữ. Ghi nhận, không phải lỗi mới.
- Dòng ↓ xuống dòng trong prototype ở 375px (rủi ro cũ) đã hết vì nút ↑ ↓ đã bỏ.
- Lệch ảnh lịch 12–13% (calendar-details, tối 12%) không thuộc thay đổi này; đã có từ trước, hơi trên khoảng 1–12% ghi ở `docs/lessons-learned.md`.
- Rule CSS chết `.assign-form .field > select` (khoảng dòng 212 của `app.css`): ứng viên dọn dẹp, chưa đổi.

## Cần bạn quyết
- Merge change/separate-assign-editor vào main? Push? Tăng version / tag (hiện 0.5.1)?
