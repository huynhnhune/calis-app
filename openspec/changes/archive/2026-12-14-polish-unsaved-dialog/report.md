# Báo cáo: polish-unsaved-dialog
Ngày: 2026-12-14 · Nhánh: change/polish-unsaved-dialog · Kết quả: ⚠️ còn việc (chưa merge vào main; hộp thoại của prototype chưa được mở ra xem)

## Người dùng thấy gì thay đổi
- Hộp thoại "Bỏ thay đổi?" (và "Bỏ bài đang soạn?", "Chép đè bài đang soạn?") không còn bị cắt nút bên phải trên điện thoại: hai nút nằm gọn trong hộp, tự xuống dòng khi không đủ chỗ, mỗi nút cao ít nhất 44px.
- Hộp thoại có kiểu của thẻ trong app: viền, bo góc, khoảng cách theo token; tiêu đề cỡ tiêu đề thẻ (18px, đậm) thay vì chữ to mặc định; chữ nội dung 15px.
- Cùng một thành phần dùng cho "Khôi phục dữ liệu mẫu" và "Ảnh phóng to", nên các hộp thoại này cũng đồng bộ theo.
- Không đổi: chữ, thứ tự nút, cách hoạt động, cơ sở dữ liệu. Prototype có hộp thoại giống vậy.
- Cách hiểu "đồng bộ" đã làm: giống thẻ của app, một component cho mọi hộp thoại xác nhận. Nếu ý khác, cần nói để làm lại.

## BR (PO): scenario
| Scenario | Test | Kết quả |
|---|---|---|
| Không có (đổi giao diện, không có scenario mới; `skip_specs`) | `assign.test.tsx` giữ nguyên làm lớp bảo vệ (64/64) | ✅ |

## EA (SA): quyết định chính
- Không có EA riêng: TL viết `design.md` ngắn (vấn đề, bố cục đích, tệp, cách kiểm tra).
- Sửa một lần ở `ConfirmDialog.tsx` bằng style props theo token, không thêm recipe vào `theme.ts`, không đụng `app.css`.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 [ui] ConfirmDialog | dev-1 | qe-2 | 1 (bỏ `maxWidth` thừa, commit 0afbaf9; chấp nhận không squash) | cad629e | Haiku 5.5 low |
| FB-2 [proto] hộp thoại prototype | dev-2 | qe-2 | 0 | 1fa1b33 | Haiku 5.5 low |

## Kiểm thử (QE)
- npm run check: exit 0 (web 119/119, domain 22/22, database 89/89, typecheck và openspec ổn); e2e 31/31; dựng lại demo không làm bẩn git.
- Màn hình: qe-2 đạt cả 5 hộp thoại của app ở 320/360/768px, sáng và tối (nút 44px, thẻ cách mép tối thiểu 16px, không cuộn ngang, tiêu đề 18/800, chữ 15px, viền và bo góc đều nhau). Ảnh chụp do QE mở xem.
- `visual:compare`: chỉ để tham khảo, không phải phán quyết.
- Chưa mở: hộp thoại "bỏ thay đổi" của prototype trên màn hình (chỉ kiểm CSS); chấp nhận như một khoảng trống đã ghi.

## Review và merge (TL)
- FB-1 chỉ đổi `ConfirmDialog.tsx`; props, nhãn, thứ tự nút không đổi. Nhỏ: thừa khoảng trắng trước `border=` ở dòng `width`, không chặn.
- FB-2 chỉ đổi 4 dòng CSS trong `prototype/index.html` (+ demo); dùng token có sẵn.
- Hai FB không chung tệp; commit test không có vì chỉ đổi giao diện (theo thẻ).

## Còn mở / rủi ro
- Prototype: hộp thoại chưa được xem trực tiếp.
- `docs/ui-spec.md` chưa có quy tắc nào cho hộp thoại; không đổi vì không có quy tắc UI nào bị thay.
- Nhánh này tách từ `change/separate-assign-editor` (chưa merge vào main); merge vào main cần cả hai.

## Cần bạn quyết
- "Đồng bộ" đúng như cách hiểu ở trên không?
- Merge change/polish-unsaved-dialog (cùng `change/separate-assign-editor`) vào main? Push? Tăng version / tag?
