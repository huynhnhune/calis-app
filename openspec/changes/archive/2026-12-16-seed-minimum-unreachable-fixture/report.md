# Báo cáo: seed-minimum-unreachable-fixture
Ngày: 2026-12-16 · Nhánh: change/seed-minimum-unreachable-fixture · Kết quả: ✅ hoàn tất (chưa merge vào main, chờ bạn quyết)

## Người dùng thấy gì thay đổi
- Dữ liệu dùng thử có thêm thử thách cam kết "Thử thách 23 ngày" (mức tối thiểu 96%). Đông đã có 12 lượt, nên không còn đạt được mức tối thiểu và dòng của Đông hiện nhãn "Không thể đạt 96%".
- Bản mẫu (prototype, ver 12) và demo đã được dựng lại giống như vậy.
- Không đổi luật nghiệp vụ, không đổi giao diện; chỉ thêm dữ liệu mẫu và một test.

## BR (PO): scenario
Thay đổi này không có spec mới (skip_specs: true).
| Scenario | Test | Kết quả |
|---|---|---|
| Minimum no longer reachable (hành trình e2e) | `apps/web/e2e/journeys.spec.ts` | ✅ |

## EA (SA): quyết định chính
- Chọn phương án (b): min_rate 0.96 (bạn quyết 2026-12-16).
- Giữ nguyên câu phạt "Bao nước cả nhóm một buổi" (bạn quyết 2026-12-16).

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 seed + e2e | dev-1 | qe-2 | 0 | 9206d62 | Haiku 5.5 |
| FB-2 prototype ver 12 + demo | dev-2 | qe-2 | 0 | ec29b1e | Haiku 5.5 |

## Kiểm thử (QE)
- `npm run check`: exit 0 (knowledge 0 lỗi; openspec validate 12/12; web 119/119; domain 22/22; database 89/89).
- e2e đầy đủ trên cổng riêng 5199, không dùng lại server cũ: 33/33 đạt. Lần chạy trước dùng nhầm vite cũ ở :5179 của checkout khác và báo 2 lỗi; đó là lỗi môi trường, không phải lỗi sản phẩm.
- qe-1 (chức năng) PASS; qe-2 (trải nghiệm) PASS: bố cục ở 320/390/768/1280, sáng và tối, nhãn "Không thể đạt 96%" vừa khung, demo khớp.

## Review và merge (TL)
- Chỉ các file trong thẻ thay đổi; test commit trước feat commit; không `.skip`, không debug.

## Còn mở / rủi ro
- Quan sát, chưa sửa (ngoài phạm vi): thử thách cam kết chưa có buổi tập vẫn hiện nút "Điểm danh" và ô ảnh (Challenges.tsx khoảng dòng 154, 162 phụ thuộc cam kết và thành viên, không phụ thuộc buổi tập).
- Rủi ro nhánh `change/google-sign-in` (đã commit, chưa merge, dựa trên main cũ 79cbe5f): không đụng seed hay code thử thách, nên không ảnh hưởng thay đổi này. Nhưng nhánh đó xoá class `comment-toggle` trong GroupScreen.tsx, xoá `.react.comment-toggle{min-height:44px}` trong app.css và xoá test "Narrow phone: Nhóm comment toggle is a 44px target" (bản sửa PR #4, đã có trên origin/main 3c022bf). Nếu merge nguyên trạng vào main sẽ làm lỗi nút bình luận 40px (M-38) quay lại. Cần rebase nhánh đó lên main trước khi merge.
- Quy trình: cây làm việc chung bị phiên khác chuyển sang change/google-sign-in giữa chừng; QE và TL làm trong worktree riêng.
- `docs/ui-spec.md` không đổi vì không có luật giao diện nào đổi.

## Cần bạn quyết
- Merge change/seed-minimum-unreachable-fixture vào main? Push? Tăng version / tag? Deploy hoặc đăng demo? Chưa làm việc nào trong số này.
- Xử lý nhánh change/google-sign-in (rebase lên main) trước khi merge.
