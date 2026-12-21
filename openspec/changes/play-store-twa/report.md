# Báo cáo: play-store-twa
Ngày: 2026-12-21 · Nhánh: change/play-store-twa · Kết quả: ⚠️ còn việc (phần code đã xong và qua kiểm thử; chưa lưu trữ change vì chưa có dấu vân tay thật)

Change này CHƯA được archive. Theo quy tắc của BR, change chỉ được archive sau khi SHA-256 thật được ghi vào `assetlinks.json` và deploy (bước M18). Nhánh chưa merge vào main, chưa push, chưa deploy.

## Người dùng thấy gì thay đổi
- Có app Android (Trusted Web Activity, gói `vn.calislvt.app`) để cài từ Google Play bản Internal testing cho nhóm 10 đến 12 người, không cần trang công khai. Giới hạn của Internal testing là 100 người nên 12 thành viên vẫn đủ.
- Trang Quyền riêng tư nhắc tới app Android, ngay sau câu về iOS.
- Web app có icon PNG 192/512 và icon maskable, nên cài từ Chrome cũng đẹp hơn.
- Hiện app Android chưa chạy thật: file `assetlinks.json` đang chứa dấu vân tay giữ chỗ, nên khi mở sẽ còn thanh địa chỉ cho đến khi bạn deploy dấu vân tay thật.

## BR (PO): scenario
Chi tiết 14 yêu cầu, 35 kịch bản nằm trong `specs/android-app/spec.md`. Các kịch bản có test tự động được QE kiểm tra; phần cần điện thoại thật là các bước thủ công M2 đến M18 bên dưới.

| Nhóm | Test | Kết quả |
|---|---|---|
| Icon và manifest (FB-1, FB-5) | `Maskable icon background fills the square`; `Manifest lists PNG icons 192 and 512`; `SVG icon is no longer maskable`; `Every manifest icon is served at its stated size`; `Manifest lists a maskable icon` | Đạt |
| Asset links (FB-2, FB-5, FB-6) | `Placeholder fingerprint fails the asset links check`; `Project check ignores the placeholder`; `Real fingerprint passes the asset links check`; `Built site serves asset links as JSON`; `Fingerprints have the SHA-256 form`; `Tester opens the Android app without an address bar` (phần tự động) | Đạt |
| Git, quyền riêng tư, TWA (FB-3, FB-5) | `Privacy page names the Android app`; `Key files are ignored by git`; `No key file is tracked`; `Phone without usable Chrome`; `Member turns on notifications in the Android app`; `Privacy page opens without signing in` | Đạt |
| Hướng dẫn (FB-4) | `Guide lists the steps in order`; `Guide covers Play's App content`; `Guide explains the 12-tester rule is not about the group` | Đạt |

Review spec (SA): các mục đã sửa và câu bạn đã trả lời nằm trong `spec-review.md` (Q1 đến Q6, A1 đến A4).

## EA (SA): quyết định chính
- Đóng gói bằng Trusted Web Activity (không dùng WebView); điện thoại không có Chrome dùng được thì mở trong trình duyệt có thanh địa chỉ.
- Play App Signing; khóa upload và mật khẩu lưu ở nơi an toàn, không commit (đã có ignore rule và test).
- Địa chỉ web là địa chỉ `*.pages.dev` hiện tại, cố định trong bản build Android.
- Chỉ `apps/android/twa-manifest.json` được commit trong thư mục Android; việc build và upload làm theo `docs/android-play.md`.
- Thêm server thứ ba (cổng 5181) trong e2e để kiểm tra site đã build.

## FB (TL): phân việc
| FB | Việc | Dev | QE | Vòng sửa | Merge | Model |
|---|---|---|---|---|---|---|
| FB-1 | Icon Android và web manifest | dev-1 | qe-2 | 0 | Đã merge | Haiku |
| FB-2 | `assetlinks.json`, `_headers`, `check:assetlinks` | dev-2 | qe-1 | 0 | Đã merge | Haiku |
| FB-3 | Git ignore, câu Android trên trang riêng tư, `twa-manifest.json` | dev-3 | qe-1 | 0 | Đã merge | Haiku |
| FB-4 | Hướng dẫn `docs/android-play.md` và mục README `Android app` | dev-3 | qe-2 | 0 | Đã merge | Haiku |
| FB-5 | e2e site đã build trên cổng 5181 | dev-1 | qe-2 | 0 | Đã merge | Haiku |
| FB-6 | Kiểm tra chéo (dạng SHA-256, host của TWA) | dev-2 | qe-1 | 0 | Đã merge | Haiku |

## Kiểm thử (QE)
- qe-1 (chức năng): `npm run check` thoát 0 (knowledge 38 file, web 197, domain 22, db 113); `openspec validate --strict` hợp lệ; e2e 40/40; `check:assetlinks` báo lỗi bằng thông báo giữ chỗ, đúng như thiết kế cho đến khi có dấu vân tay thật.
- qe-2 (trải nghiệm): trang Quyền riêng tư ở 320, 390 và 1280 px, sáng và tối, không tràn ngang, câu Android nằm sau câu iOS; manifest và các icon trả 200 đúng loại; `assetlinks.json` trả 200 `application/json` với giá trị giữ chỗ; màn đăng nhập của app hiển thị ở cả hai theme.
- Chưa kiểm thử trên điện thoại thật (xem các bước thủ công).

## Review và merge (TL)
- Cả sáu FB đều được QE đạt rồi mới merge; các commit `test` đứng trước `feat`.
- Ghi nhận mô tả thẻ FB-2 và FB-6: bước đổi dấu vân tay sang chữ thường không có tác dụng vì giá trị giữ chỗ chỉ có chữ số. QE đã dùng chữ `0a:` để thử và nó vẫn làm regex fail như dự định. Các thẻ sau cần ghi lại câu này cho đúng.
- Kiểm tra bắt buộc ở bước tích hợp (app-shell journey khi cổng 5179 và 5183 rảnh) nằm trong e2e 40/40 của qe-1.

## Còn mở / rủi ro
- Dấu vân tay SHA-256 thật: chưa có. Phải lấy từ Play Console sau khi tải bản đầu tiên lên, ghi vào `apps/web/public/.well-known/assetlinks.json`, rồi deploy (M18). Sau đó chạy `npm run check:assetlinks`, và mới archive change.
- Địa chỉ `*.pages.dev` chính xác: bạn cần đưa cho team trước khi build, vì nó cố định trong bản Android.
- Tài khoản Google Play Console: bạn tự đăng ký, trả 25 USD một lần, xác minh danh tính và một thiết bị Android, rồi thêm Gmail từng tester.
- Hai điểm cần PO/SA quyết, chưa sửa trong lần merge:
  1. Mâu thuẫn trong FB-4: `docs/android-play.md` dòng 11 khuyên mỗi điện thoại chỉ giữ một trong hai (web hoặc Android), trong khi bước 9 (M14) nói cài cả hai vẫn chỉ nhận một thông báo. Cả hai đều theo chữ trong spec (kịch bản "Both installs on one phone give one notification" và A4). Cần chọn một cách diễn đạt.
  2. Câu M5 trong bước 9: kết quả mong đợi và cụm "used through the web version" chưa đủ dễ hiểu cho người bảo trì không phải lập trình viên. Cần quyết có viết lại không.
- Các phần dùng web khi lỗi (đăng nhập Google, thông báo trên app Android) chỉ biết được sau khi thử một máy thật (Q6).
- Kiểm tay theo thiết kế: các bước dưới đây do bạn làm trên điện thoại hoặc trình duyệt; bạn chưa xác nhận bước nào.

### Các bước thủ công của bạn (M2 đến M18)
Chi tiết theo thứ tự nằm trong `docs/android-play.md`.
- M2: cài web app từ Chrome trên điện thoại (production).
- M3: kiểm tra production trả `assetlinks.json` dạng JSON (`curl -sI` sau deploy).
- M4: tester mở app Android và không thấy thanh địa chỉ (sau bước 8 của hướng dẫn).
- M5: khi dấu vân tay còn giữ chỗ, app hiện thanh địa chỉ (kiểm trước bước 8).
- M6: dữ liệu nhóm giống hệt bản web (điện thoại và trình duyệt).
- M7: không có mạng thì mở như Chrome hiện nay (chế độ máy bay).
- M8: điện thoại không dùng được Chrome (tắt Chrome trong Cài đặt) vẫn mở được.
- M9: thành viên đăng nhập Google trong app Android.
- M10: người ngoài nhóm chỉ thấy ô nhập mã.
- M11: bật thông báo trong app Android (xem icon lớn).
- M12: cài mới không bị hỏi quyền khi mở app.
- M13: chạm thông báo thì mở app Android (khi app đang đóng).
- M14: cài cả hai bản trên một máy chỉ nhận một thông báo.
- M15: tester trong danh sách cài được qua link opt-in; M16: tài khoản ngoài danh sách không cài được.
- M17: thêm thành viên thứ 12 làm tester.
- M18: người bảo trì build và upload theo hướng dẫn, ghi SHA-256 thật vào `assetlinks.json`, deploy; sau đó mới archive change.

## Definition of done
- [x] BR approved; every scenario has a test with its exact name (test commit before feat commit). Các kịch bản cần điện thoại thật có bước thủ công M2 đến M18 thay cho test tự động.
- [x] Every FB passed QE and was merged by the TL
- [x] Integration: `npm run check` green; e2e green; touched screens checked at 320–1280px in light and dark, screenshots opened (qe-2: trang riêng tư ở 320/390/1280 px, sáng và tối)
- [ ] Prototype updated, demo and Chakra build rebuilt, visual parity run. Không áp dụng: không có thay đổi giao diện trong app; chỉ đổi file tĩnh và trang riêng tư. Không chạy lại parity.
- [x] `knowledge/product/overview.md` (with "Last updated") and `knowledge/log.md` updated; `docs/ui-spec.md` not changed, no UI rule changed
- [ ] `report.md` written; change archived. Báo cáo đã viết; change CHƯA archive (chờ dấu vân tay thật được deploy).
- [ ] Merge, version and tag: asked. Chưa làm; xem mục dưới.

## Cần bạn quyết
- Merge change/play-store-twa vào main? Push? Tăng version / tag? (Việc gộp iOS vào main đã làm cục bộ theo đồng ý của bạn, chưa push.)
- Chọn cách diễn đạt cho hai điểm mở ở trên (cài cả hai bản; câu M5).
- Cho team biết địa chỉ `*.pages.dev` chính xác và khi nào bạn đăng ký xong tài khoản Play Console.
