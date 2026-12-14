# Báo cáo: fix-comment-button-tap-target
Ngày: 2026-12-15 · Nhánh: change/fix-comment-button-tap-target · Kết quả: ✅ hoàn tất

## Người dùng thấy gì thay đổi
- Nút `Bình luận` / `Bình luận <n>` ở tab Nhóm cao ít nhất 44px (trước đó 40px), dễ bấm hơn trên điện thoại hẹp.
- Bốn nút emoji vẫn cao 40px đúng theo ui-spec §3. Chữ, thứ tự và cách hoạt động không đổi.

## BR (PO): scenario
Sửa lỗi chỉ về giao diện, nhanh (không PO, không SA), không có scenario mới. Luật nằm ở docs/ui-spec.md §3 và scenario "Mobile layout / Narrow phone" của app-shell. Lỗi M-38 do QA toàn bộ vai người dùng tìm ra, chủ dự án duyệt sẵn ngày 2026-12-15.
| Scenario | Test | Kết quả |
|---|---|---|
| (không có scenario mới) | `Narrow phone: Nhóm comment toggle is a 44px target` | ✅ đỏ trước khi sửa (40px), xanh sau khi sửa |

## EA (SA): quyết định chính
- Giữ nguyên `.react` (40px), thêm class thứ hai `comment-toggle` chỉ cho nút bình luận: `.react.comment-toggle { min-height: 44px }`.
- Giữa chừng bổ sung `.reacts { align-items: center }`, vì nút 44px làm các nút emoji bị kéo giãn lên 44px khi cùng một dòng (thấy ở 390px).
- Test e2e trước đó cho mọi `.react` thấp 40px, nên che mất lỗi này. Giờ chỉ miễn cho nút emoji.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 [ui]+[e2e] nút 44px, test | dev-1 | qe-2 | 0 (test được mở rộng lên 320/360/390) | b01ee87 | Haiku 5.5 |
| FB-2 [proto] prototype, demo | dev-2 | qe-2 | 0 | 9b5dd3e | Haiku 5.5 |

## Kiểm thử (QE)
- `npm run check`: exit 0 (qe-1). e2e: 32/32 (`--workers=1`).
- qe-2: bản dựng Chakra cho nút bình luận 44px và nút emoji 40px; `visual:compare` 2/2 khác biệt chỉ do dữ liệu mẫu. Kiểm tra ở 320, 360, 390px, sáng và tối, 13 nút bình luận 44px, 52 nút emoji 40px, không cuộn ngang.
- Ghi chú: chủ dự án yêu cầu xác nhận ở 320–1280px; ngoài test tự động ở 320/360/390px, phần 768–1280px do qe-2 xem theo ảnh chụp lúc tích hợp.

## Review và merge (TL)
- Diff của FB-1 chỉ gồm 3 file trong thẻ; commit test trước commit feat; không `.skip`/`.only`.
- Ghi lại thay đổi hợp đồng giữa chừng (`align-items: center`) vào design.md và cả hai thẻ trước khi merge.
- `npm run typecheck` xanh sau khi merge.

## Còn mở / rủi ro
- Không có. `layout.spec.ts` sẽ bắt lại nếu có nút nào khác dùng `.react` mà thấp hơn 44px.

## Cần bạn quyết
- Merge change/fix-comment-button-tap-target vào main? Push? Tăng version / tag?
