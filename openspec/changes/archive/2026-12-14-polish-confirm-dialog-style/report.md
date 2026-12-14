# Báo cáo: polish-confirm-dialog-style
Ngày: 2026-12-14 · Nhánh: change/polish-confirm-dialog-style · Kết quả: ⚠️ còn việc (chưa merge vào main; một nhãn chưa mở trên màn hình)

## Người dùng thấy gì thay đổi
- Hộp thoại xác nhận ("Bỏ bài đang soạn?", "Bỏ thay đổi?", "Chép đè bài đang soạn?", "Khôi phục dữ liệu mẫu", "Ảnh phóng to") đúng style của app: tiêu đề cùng kiểu tiêu đề thẻ, chữ nội dung màu nhạt (muted), hai nút **bằng nhau**, cao 48px, nút trái viền xám như nút của app, nút phải chữ và viền màu nguy hiểm (app không có nút đỏ đặc nên không tô đặc).
- Nền phía sau tối rõ hơn (đen 60%) để hộp thoại nổi lên như một lớp riêng.
- "Ảnh phóng to" của chủ ảnh: "Đóng" và "Xóa ảnh" nằm cạnh nhau trong cùng hàng nút (trước đây "Xóa ảnh" nằm trong thân hộp, hai nút lệch cỡ: 83px và 254px). Sau khi bấm "Xóa ảnh": "Hủy" và "Xác nhận xóa" bằng nhau. Người khác chỉ thấy một nút "Đóng" rộng hết hàng.
- Không đổi: chữ, thứ tự nút (hủy bên trái), cách hoạt động, cơ sở dữ liệu. Prototype có hộp thoại "bỏ thay đổi" giống vậy.

## BR (PO): scenario
| Scenario | Test | Kết quả |
|---|---|---|
| Không có (đổi giao diện, không scenario mới; `skip_specs`; đường nhanh, không PO/SA) | `assign.test.tsx` giữ nguyên làm lớp bảo vệ (64/64); e2e `journeys.spec.ts` 9/9 | ✅ |

## EA (SA): quyết định chính
- Không có SA: TL viết `design.md` từ code (đường nhanh).
- Nút xác nhận chỉ có viền và chữ màu danger vì app không có nút danger đặc (`.btn.danger` chỉ đổi màu chữ).
- Nền tối giữ gốc đen (không dùng `--fg`, vì chế độ tối sẽ sáng lên); trong app là giá trị `rgba(0,0,0,0.6)` ở `ConfirmDialog.tsx`, không phải token Chakra như thẻ ghi.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 [ui] ConfirmDialog | dev-1 | qe-2 | 1 (nền tối 0.6, commit 470787f; không squash) | 0d1228a | Haiku 5.5 low |
| FB-2 [proto] hộp thoại prototype | dev-2 | qe-2 | 0 | cbdf8ae | Haiku 5.5 low |
| FB-3 [ui] footer của "Ảnh phóng to" (vòng sửa sau QE tích hợp) | dev-1 | qe-2 | 0 | 8c623f6 | Haiku 5.5 low |

## Kiểm thử (QE)
- npm run check (TL chạy lần cuối trên nhánh): exit 0; domain 22/22, database 89/89 (web và typecheck xanh theo cùng lần chạy).
- e2e `journeys.spec.ts` 9/9 (QE FB-3); toàn bộ e2e 31/31 trước FB-3.
- Màn hình: qe-2 mở 5 hộp thoại của app và 3 hộp thoại prototype ở 320/360/768px, sáng và tối; nền 0.6, nút bằng nhau; "Ảnh phóng to" của chủ ảnh đạt sau FB-3. Ảnh chụp do QE mở xem.
- `visual:compare`: chỉ tham khảo.
- **Chưa mở trên màn hình:** nhãn "Gỡ ảnh bìa" của ảnh bìa (trưởng nhóm). Logic nhãn có trong diff nhưng chưa ai nhìn thấy.

## Review và merge (TL)
- QE tích hợp bắt được "Ảnh phóng to" lệch nút; nguyên nhân thật là nút xóa nằm trong thân hộp ở `PhotoParts.tsx`, không phải ở footer như ghi chú ban đầu. FB-3 chuyển nó qua `onConfirm`/`confirmLabel`/`cancelLabel`; `ConfirmDialog.tsx` không đổi.
- Thẻ FB-1 nêu token `blackAlpha.600` không áp dụng được; dev dùng giá trị `rgba(0,0,0,0.6)`, chấp nhận vì cùng kết quả và khớp prototype.
- Nhỏ, không chặn: `.modal h3` trong prototype còn `letter-spacing:0` (app dùng -.01em).

## Còn mở / rủi ro
- Nhãn "Gỡ ảnh bìa" chưa mở trên màn hình.
- Ảnh trong app là hộp thoại; prototype dùng lightbox tối xóa ngay không hỏi lại. Có muốn app giống lightbox không là câu hỏi riêng.
- `docs/ui-spec.md` chưa có quy tắc cho hộp thoại; không đổi vì không có quy tắc UI nào bị thay.
- Nhánh dựa trên `change/polish-unsaved-dialog` và `change/separate-assign-editor`, chưa vào main.

## Cần bạn quyết
- Thiết kế mới của hộp thoại ổn chưa, hay muốn nút xác nhận tô đặc màu đỏ (app hiện không có kiểu này)?
- Merge ba nhánh change (separate-assign-editor, polish-unsaved-dialog, polish-confirm-dialog-style) vào main? Push? Tăng version / tag?
