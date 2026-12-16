# Báo cáo: google-sign-in
Ngày: 2026-12-16 · Nhánh: change/google-sign-in · Kết quả: ⚠️ còn việc (đăng nhập Google thật và phần cài đặt Supabase/Google chưa kiểm tra; chưa merge vào main)

## Người dùng thấy gì thay đổi
- Màn đăng nhập chỉ còn một nút `Đăng nhập bằng Google`. Không còn ô email, mã 6 số hay mật khẩu (trước đây không có gì gửi email nên không ai đăng nhập được).
- Đăng nhập Google bị hủy hoặc lỗi: quay lại màn đăng nhập với dòng "Đăng nhập Google chưa hoàn tất. Thử lại nhé."
- Có `Đăng xuất` ở tab Tôi (phần Cài đặt) và ở màn `Vào nhóm` (cho người chọn nhầm tài khoản Google). Trial mode không hiện nút này.
- Anh Phi Lê đang soạn bài chưa lưu mà đăng xuất: app hỏi trước bằng hộp thoại cũ (`Bỏ thay đổi?` / `Bỏ bài đang soạn?`). Chọn tiếp tục thì ở lại, chọn bỏ thì đăng xuất và bài bị xóa.
- Mã mời giữ nguyên: dùng được nhiều lần trong 7 ngày. Tài khoản Google của anh Phi Lê trở thành leader bằng một bước SQL một lần, không nối tài khoản theo email.

## BR (PO): scenario
| Scenario | Test | Kết quả |
|---|---|---|
| 27 scenario của `membership` (Sign in with Google, Access only for members, Sign out, Sign-out with unsaved work asks first, Leader signs in with Google, Joining with a code) | `google-sign-in.test.ts` (db), `app.test.tsx`, `onboarding.test.tsx`, `signOut.test.tsx`, `assign.test.tsx`; `membership.test.ts` (đã có) | 26/27 có test, đều xanh |
| Same email does not link accounts | Chỉ kiểm tra thủ công M7 | Ngoại lệ đã được anh chấp nhận ngày 2026-12-16 (PGlite không có Supabase Auth để nối tài khoản). Ghi trong `design.md`, mục "Accepted exception". |

## EA (SA): quyết định chính
- Luồng PKCE bằng chuyển hướng, không dùng implicit hay popup; `redirectTo` tính từ địa chỉ trang, không thêm biến môi trường.
- Không nối tài khoản theo email: tắt Email provider (S4) và chạy O2 một lần để đổi email các tài khoản cũ thành địa chỉ `retired-…@calis.invalid` trước lần đăng nhập Google đầu tiên.
- Hàm mới `hand_over_leader` (chỉ owner gọi được) để đổi leader mà vẫn đúng một leader; nhóm chưa có thì dùng `bootstrap_group`. Không đổi RLS; chỉ thêm test chứng minh.
- Kho "bài đang soạn" chuyển sang `shared/keptWork.ts` để Tôi đọc được; `useSignOut` xóa cache, bài đang soạn và hash khi đăng xuất. `signOut` dùng `scope: 'local'` (chỉ thiết bị này).
- Trial mode và prototype không đổi (trial không hiện `Đăng xuất`), nên không có FB `[proto]` và `[e2e]`.

## FB (TL): phân việc
| FB | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|
| FB-1 [db] hand_over_leader và test quyền đọc | dev-1 | qe-1 | 0 (một commit test sửa trước feat) | 565aa64 | Haiku |
| FB-2 [ui] đăng nhập Google và cổng App | dev-2 | qe-2 | 0 | 03c950c | Haiku |
| FB-3 [ui] đăng xuất và bài đang soạn | dev-3 | qe-1 | 0 (2 chỉnh sửa thẻ: mock `trial: false`, test "Dropping" kiểm tra bằng mount lại) | 75c22d1 | Haiku |

Cả ba FB chạy song song ở wave 1, không dùng chung file.

## Kiểm thử (QE)
- `npm run check`: exit 0. Web 135/135, domain 22/22, db 97/97, openspec 12/12, knowledge 0 vấn đề.
- e2e `--workers=1`: 31/31 passed.
- Màn hình (qe-2): Tôi, Giao bài và hộp thoại bài chưa lưu đạt ở 320 và 1280px, sáng và tối. Chưa xem được ở trial mode: màn đăng nhập, nút `Đăng xuất` ở `Vào nhóm`, dòng `Đăng xuất` ở Tôi.

## Review và merge (TL)
- Tên nhánh trong lời nhắn của orchestrator sai (nhánh `worktree-agent-*` cũ); lấy nhánh thật từ `git worktree list` và so commit.
- Hai thẻ FB-3 phải bổ sung giữa chừng (mock thiếu `trial`; hộp thoại không tự đóng khi test giữ màn hình). Đã sửa thẻ, không đổi hành vi code.
- Không phát hiện lỗi nào khác khi review; không có `.skip`, `.only`, log gỡ lỗi.

## Còn mở / rủi ro
- Việc thủ công của anh (không phải việc của dev; không ghi giá trị nào vào repo): P0 tạo dự án Supabase dev (chưa có, cũng chưa có group); O1 áp migration đến `20261128002000`; S1–S5 cài Google và Supabase; O2 trước lần đăng nhập Google đầu tiên nếu dự án có tài khoản email cũ; O3 bước leader (dự án mới, chưa có group: `bootstrap_group`); rồi kiểm tra M1–M10 trên dự án dev (đăng nhập Google thật, hủy/Back, tải lại, đăng xuất, M7 không nối email, M9 refresh token bị từ chối, M10 iPhone Safari và app trên màn hình chính).
- Màn đăng nhập, `Đăng xuất` ở `Vào nhóm` và dòng `Đăng xuất` ở Tôi chưa được nhìn bằng mắt ở 320–1280px, sáng/tối, vì trial mode không hiện chúng; cần xem khi chạy `npm run dev` với Supabase thật.
- Hai câu chữ mới cần PO xem lại: "Đăng nhập Google chưa hoàn tất. Thử lại nhé." và "Chưa đăng xuất được. Kiểm tra mạng rồi thử lại."
- Access token đã cấp trước khi đăng xuất vẫn dùng được đến khi hết hạn (mặc định 1 giờ); refresh token bị thu hồi (M9 kiểm tra). Rút ngắn thời hạn JWT là cài đặt trên dashboard, chưa làm.
- Tài khoản leader cũ (nếu có group với leader làm tay) vẫn ở lại làm member nên Nhóm có thể hiện hai "Phi Le"; xóa thành viên là việc của change sau.
- iOS app trên màn hình chính có kho lưu riêng, chuyển hướng OAuth có thể kết thúc ở Safari (M10 kiểm tra).
- Push subscription vẫn còn trên thiết bị sau đăng xuất (ngoài phạm vi).

## Cần bạn quyết
- Merge change/google-sign-in vào main? Push? Tăng version / tag? (Chưa làm gì trong số này.)
