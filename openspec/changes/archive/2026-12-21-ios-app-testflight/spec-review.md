# Spec review: ios-app-testflight

Reviewer: SA · 2026-12-20 · Stakeholder's words: "lên plan build ipa deploy apple account, vẫn giữ bản web".

**Verdict: fix-first.** The BR traces well to the stakeholder and to the approved decisions, and `openspec validate ios-app-testflight --strict` passes. But two choices change its size by an order of magnitude and are not asked yet (Q1 technology, Q3 distribution), one scenario is false under the recommended distribution (F1), and the notification part misses two cases that appear the day a member installs (Q4 double notifications on one iPhone, Q5 sign-out). Fix the items below, put Q1–Q7 to the stakeholder, then approve.

Checked: 8 requirements, 31 scenarios (ios-app 6 / 22, notifications 2 / 9).
Code read: `supabase/migrations/20261128000800_notifications.sql`, `20261128001200_push_delivery.sql`, `20261128001300_supabase_only_push_cron.sql`, `20261128000900_supabase_only_storage_cron.sql:28`, `20261128002000_leader_handover.sql`, `supabase/functions/send-push/{index,deliver}.ts`, `supabase/tests/challenges-notifications.test.ts`, `apps/web/src/shared/{keptWork,useSignOut}.ts`, `apps/web/src/shared/api/supabaseApi.ts`, `apps/web/src/features/profile/{NotificationSettings,ProfileScreen}.tsx`, `apps/web/src/features/onboarding/SignIn.tsx`, `apps/web/public/{sw.js,privacy.html}`, `openspec/specs/{notifications,membership,app-shell}/spec.md`, `docs/ui-spec.md`. Xcode 27.3 is installed on this Mac.

## Fix first (PO)

1. **fix-first · ios-app / Install the iOS app… · Scenario: Person without an invitation cannot install.**
   Evidence: proposal open question 3 recommends external testers "invite by email or link". A TestFlight public link lets anyone who has the link install (Apple caps it at 10,000 testers), so the requirement "A person who was not invited SHALL NOT be able to install it" is false under the recommended option. It is also Apple's behaviour, not the app's: no test the team writes can reach it.
   Fix: state what protects the group instead, which the code already enforces: a person who installs without being a member sees only `Vào nhóm` and no group data (already the scenario "Non-member on iOS sees only the code entry"). Keep the install restriction only if Q3 is answered "internal testers" or "email invitations only", and then mark it as a manual check.
   **Fixed (PO, 2026-12-20):** Scenario removed. The requirement now says membership, not the install, protects the data (covered by "Non-member on iOS sees only the code entry"). The proposal's Out of scope says the install restriction becomes a manual check only if Q3 is internal testers or email only.

2. **fix-first · ios-app / Sign in on the iOS app with Google · Scenario: Cancelled Google sign-in on iOS stays signed out.**
   Evidence: "a Vietnamese message says the sign-in did not finish" is not an exact observable. The web shows `Đăng nhập Google chưa hoàn tất. Thử lại nhé.` (`apps/web/src/features/onboarding/SignIn.tsx:23`).
   Fix: THEN names that exact text.
   **Fixed (PO, 2026-12-20):** THEN now reads: they see the message `Đăng nhập Google chưa hoàn tất. Thử lại nhé.`

3. **fix-first · notifications / Opt-in subscriptions (existing) vs the new Scenario: Turning off on iOS keeps the web device.**
   Evidence: the approved scenario "Turn notifications off" says THEN "no notification is queued for Becky" (`openspec/specs/notifications/spec.md:60-63`). That holds only when Becky has one device: `enqueue` queues while any subscription of the member exists (`20261128000800_notifications.sql:37-43`). The new scenario makes two-device members the normal case, so the two read as a contradiction.
   Fix: add a MODIFIED block for `Opt-in subscriptions` whose "Turn notifications off" GIVEN says Becky turned notifications on "on her only device"; keep its other three scenarios word for word. The proposal's "existing requirements stay as they are" changes to "one scenario's GIVEN is narrowed".
   **Fixed (PO, 2026-12-20):** Added MODIFIED `Opt-in subscriptions`: "Turn notifications off" GIVEN is now "on her only device"; the other three scenarios are copied word for word. The proposal's Modified Capabilities says so.

4. **fix-first · notifications / Opt-in on the iOS app · missing unhappy path: blocked permission.**
   Evidence: iOS asks for notification permission once; after "Don't Allow" the app cannot ask again. The web has a `denied` state with its own text (`NotificationSettings.tsx:43`: `Bạn đã chặn thông báo. Vào Cài đặt …`). The BR covers the refusal itself but not what the Tôi tab shows afterwards.
   Fix: add a scenario: GIVEN Leo refused notifications on the iOS app, WHEN Leo opens `Thông báo` in the Tôi tab, THEN he sees that notifications are blocked and how to allow them in the iPhone's Settings (exact text by the PO, following the web's), and no `Bật thông báo` button.
   **Fixed (PO, 2026-12-20):** Added scenario "Blocked notifications on iOS point to Settings" with the text `Bạn đã chặn thông báo. Vào Cài đặt của iPhone, cho phép thông báo cho app rồi quay lại đây.` (from the web's denied text) and no `Bật thông báo` button.

5. **fix-first · notifications / Delivery to the iOS app · missing: tapping a notification.**
   Evidence: on the web each kind opens a place: `session_cancelled` → `/#schedule`, `assigned` → `/#today`, `comment` → `/#group`, others `/` (`supabase/functions/send-push/deliver.ts:37`, `apps/web/public/sw.js:6-9`). The BR says nothing about the tap on iOS.
   Fix: add a scenario that a tap opens the app on the same tab as on the web (one scenario per kind, or one with a table), and one for a notification arriving while the app is open (proposed default: shown as a banner as well).
   **Fixed (PO, 2026-12-20):** Added requirement "Tapping a notification on the iOS app": one scenario per kind (reminder, poke, personal workout → Lịch; cancelled session → Tập chung; comment → Nhóm, from `deliver.ts` URL_FOR and `App.tsx` tab ids) and "Notification while the iOS app is open shows a banner" (default A9).

6. **fix-first · ios-app / Same group data and rules · requirement wording.**
   Evidence: the requirement says the iOS app follows the same rules "because they are enforced in the database". Many behaviours the members see are client-side today: the leader's Giao bài dot (`app-shell` Navigation), the unsaved-work questions (`workout-assignment` "Closing or copying over unsaved work asks first"), date and row formats (`packages/domain/src/format.ts`, `rows.ts`), photo compression to about 200 KB (`infrastructure.md`), the error texts. The five scenarios cover only database rules.
   Fix: after Q1/Q2, say which existing capability specs apply to the iOS app unchanged (for example "every requirement of `app-shell` except Trial mode, `daily-log`, `training-calendar`, …") instead of "the same rules". That list is what the QE will test against.
   **Fixed (PO, 2026-12-20):** Requirement text now lists the specs the iOS app meets: membership, training-calendar, daily-log, park-sessions, workout-library, workout-assignment, challenges, community, profile, notifications and app-shell, except app-shell Trial mode and the Safari-only Home Screen scenario. A1 notes the list shrinks if Q1 is (c).

7. **fix-first · ios-app / Sign in · Scenario: Reopening the iOS app keeps a member signed in; Install · Scenario: Installed build still opens after seven days.**
   Evidence: both are fine as behaviour, but "eight days ago" cannot be reached by an automated test, and the 90-day TestFlight expiry the proposal names (Impact) has no scenario or owner.
   Fix: keep the scenarios; add to Assumptions or a requirement who uploads a new build before day 90 and what a member does when a build has expired (proposed default: TestFlight shows the build as expired, the member uses the web app until the next build).
   **Fixed (PO, 2026-12-20):** Added requirement "New build before the TestFlight build expires" with "New build uploaded before day 90" and "Expired build sends the member to the web app" (both manual checks); "Installed build still opens after seven days" kept and marked as checked by hand; default A10.

8. **fix-first · notifications / Opt-in on the iOS app · wording.**
   Evidence: the approved spec says "Profile tab" (`notifications/spec.md:57,66`); the BR says "Tôi tab", which is the label on screen (`app-shell` Navigation, glossary). On the web `Bật thông báo` sits inside the `Thông báo` row, which opens first (`NotificationSettings.tsx:30-36`).
   Fix: use "Tôi tab" consistently and say "opens `Thông báo` and taps `Bật thông báo`".
   **Fixed (PO, 2026-12-20):** iOS scenarios say "Tôi tab" and "opens `Thông báo` in the Tôi tab, taps `Bật thông báo`". The approved web scenarios keep "Profile tab" word for word inside the MODIFIED block.

9. **fix-first · proposal / Open questions.** Replace questions 1–10 with the merged list below once the stakeholder sees them; several become moot depending on Q3 (internal testers need no Beta App Review, so old questions 4, 5 and 8 drop out).
   **Fixed (PO, 2026-12-20):** Proposal open questions replaced by Q1–Q7 with the recommended options; A1–A5 kept, the SA's defaults added as A6–A10 (the sixth is A2 and A3). `knowledge/decisions/ios-app.md` matches.

## Questions for the stakeholder (Vietnamese)

**Q1. Công nghệ cho app iOS (quyết định kích thước của việc này).**
App web hiện có 73 yêu cầu, 165 kịch bản, khoảng 2.900 dòng giao diện React cùng các hàm định dạng ngày và bài tập. Quyết định `infrastructure.md` ghi "SwiftUI", tức là viết lại toàn bộ giao diện bằng Swift và mọi kiểm thử giao diện.
- **(a) Đề xuất: vỏ app iOS gói chính app web hiện tại** (WKWebView/Capacitor), thêm phần gốc iOS cho đăng nhập Google và thông báo APNs. Dùng lại 100% màn hình và kiểm thử; mỗi lần sửa web là app iOS có luôn. Rủi ro: App Store có thể từ chối app "chỉ là web" (guideline 4.2), nhưng TestFlight nội bộ không bị duyệt. Đổi quyết định SwiftUI thành "vỏ gốc trước, SwiftUI khi cần lên App Store".
- (b) SwiftUI, đủ mọi tính năng như web: đúng quyết định cũ, nhưng là một app thứ hai phải giữ giống hệt web mỗi lần thay đổi; nhiều lần lớn hơn (a).
- (c) SwiftUI, bản đầu nhỏ (Lịch, ghi buổi tập, Tôi, thông báo); Giao bài, thử thách có ảnh, Nhóm vẫn dùng web. Nhỏ hơn (b) nhưng thành viên phải dùng hai app.
Thay đổi: (a) gần như bỏ được câu hỏi Q7 cũ và giữ nguyên quy tắc giữ bài chưa lưu như web; (b)/(c) cần thêm bộ kiểm thử Swift mới.

**Answer (stakeholder, Gate 1, 2026-12-20):** (a) vỏ iOS bọc bản web (WKWebView/Capacitor). BR: Why, Impact; `infrastructure.md` and `ios-app.md` updated.

**Q2. "Lên plan" nghĩa là chỉ lập kế hoạch hay làm luôn bản build đầu tiên?**
- **(a) Đề xuất: làm luôn đến bản build đầu tiên trên TestFlight**: đội viết thiết kế, code, kiểm thử; anh/chị tự làm các bước trên tài khoản Apple (đăng ký, tạo app, khóa APNs) theo danh sách từng bước, và bấm tải bản build lên (việc phát hành luôn hỏi trước).
- (b) Chỉ lập kế hoạch: thiết kế, danh sách việc phải làm trên Apple và ước lượng công; chưa viết code. Code làm ở một thay đổi sau.
Thay đổi: (b) thì các kịch bản trong BR chưa cần kiểm thử ở thay đổi này.

**Answer (stakeholder, Gate 1, 2026-12-20):** (a) làm đến bản build TestFlight đầu tiên. BR: Why.

**Q3. Phát hành cho nhóm qua TestFlight kiểu nào?**
- **(a) Đề xuất: TestFlight "internal testers"**: mỗi bạn được thêm làm người dùng App Store Connect (quyền thấp nhất) bằng Apple ID; tối đa 100 người, không qua Apple duyệt, có bản mới ngay. Khi đó không cần tài khoản cho người duyệt của Apple, chưa cần Sign in with Apple và chưa cần xóa tài khoản trong app (câu hỏi cũ 4, 5, 8 hết cần).
- (b) "External testers" mời qua email: mỗi phiên bản mới qua Beta App Review (thường 1–2 ngày), cần tài khoản cho người duyệt (một nhóm demo riêng), và người duyệt có thể đòi Sign in with Apple hoặc xóa tài khoản trong app.
- (c) External với link công khai: ai có link cũng cài được (vẫn phải có mã mời mới thấy dữ liệu nhóm); như (b) về duyệt.
- (d) App Store công khai: cần Sign in with Apple, xóa tài khoản trong app và trang quyền riêng tư cho iOS; thành thay đổi lớn hơn.

**Answer (stakeholder, Gate 1, 2026-12-20):** (c) TestFlight external qua link công khai. BR: requirement "Install the iOS app from a public TestFlight link" (scenario "Stranger with the link sees only the code entry"), new requirements "Apple's review uses a separate demo group" and "Privacy page names the iOS app"; proposal "Open risks" R1–R4 (4.8, 5.1.1(v), 4.2, Google verification) and new questions Q8 (plan if review rejects) and Q9 (demo group data).

**Q4. Một iPhone vừa bật thông báo ở app web (đã thêm vào Màn hình chính) vừa bật ở app iOS sẽ nhận mỗi thông báo hai lần. Xử lý thế nào?**
- **(a) Đề xuất: khi bật thông báo trong app iOS, app nhắc một dòng "Nếu đã bật thông báo ở app web trên iPhone này, hãy tắt ở đó"**; không tự xóa gì. Đơn giản, đúng quy tắc "tắt trên một máy không đụng máy khác".
- (b) Khi bật trong app iOS, máy chủ tự tắt các đăng ký Web Push của Apple (Safari) của bạn đó. Hết trùng, nhưng cũng tắt luôn Safari trên máy Mac/iPad của bạn đó nếu có.
- (c) Chấp nhận nhận hai lần.

**Answer (stakeholder, Gate 1, 2026-12-20):** (a) gợi ý tắt thông báo ở bản web; không đổi máy chủ. BR: notifications requirement "Hint against duplicate notifications on the iOS app" (3 scenarios).

**Q5. Đăng xuất trên app iOS thì iPhone đó còn nhận thông báo của người vừa đăng xuất không?**
Hiện trên web, đăng xuất không tắt thông báo (`useSignOut.ts` chỉ kết thúc phiên), nên máy đã đăng xuất vẫn hiện thông báo của người đó trên màn hình khóa.
- **(a) Đề xuất: đăng xuất trên iOS tắt thông báo của iPhone đó** (đăng nhập lại thì bấm `Bật thông báo` lại). Web giữ như hiện tại, sửa web ở thay đổi riêng nếu muốn.
- (b) Giống web: vẫn nhận cho đến khi tắt.
- (c) Sửa cả web và iOS trong thay đổi này (đi ngược "web không đổi" trong BR).

**Answer (stakeholder, Gate 1, 2026-12-20):** (a) chỉ trên iOS. BR: notifications requirement "Sign-out on the iOS app stops that iPhone's notifications" (4 scenarios); ios-app scenario "Web sign-out still keeps notifications" keeps today's web behaviour.

**Q6. Ai đứng tên tài khoản Apple Developer, và ai tải bản build mới lên ít nhất 90 ngày một lần?**
- **(a) Đề xuất: đăng ký cá nhân (không cần D-U-N-S), người đứng tên là người bảo trì app và cũng là người tải bản build.** Tên người này hiện là "nhà phát triển" trên TestFlight. Đội có thể tự động hóa việc tải lên bằng khóa API App Store Connect, nhưng mỗi lần tải vẫn hỏi anh/chị trước.
- (b) Cá nhân, Phi Le đứng tên và trả phí; người bảo trì được thêm làm Admin để tải bản build.
- (c) Tổ chức: cần pháp nhân và số D-U-N-S, mất vài tuần.

**Answer (stakeholder, Gate 1, 2026-12-20):** (a) cá nhân, người bảo trì đứng tên (Account Holder) và tải bản build lên ít nhất 90 ngày một lần (asked again after the stakeholder asked what an Account Holder is). BR: proposal Why; requirement "New build before the TestFlight build expires".

**Q7. Các bạn trong nhóm dùng iPhone đời nào, iOS bản mấy?**
Quyết định màn hình nhỏ nhất (iPhone SE đời 1 rộng 320pt; SE 2/3 rộng 375pt) và iOS thấp nhất app hỗ trợ.
- **(a) Đề xuất: hỗ trợ iOS 17 trở lên, màn hình từ 375pt**; ai máy cũ hơn dùng web.
- (b) Thấp hơn theo máy cũ nhất trong nhóm (cho biết đời máy).

**Answer (stakeholder, Gate 1, 2026-12-20):** iOS 16.4+, màn hình từ 375pt (not the recommended iOS 17). BR: requirement "Phone layout on the iOS app" and scenario "Smallest supported iPhone" (375pt, iOS 16.4).

## Defaults to confirm (Vietnamese, one line each)

- Thông báo APNs làm trong thay đổi này (câu hỏi cũ 6): **có**, vì nhắc 21:00 là lý do chính để cài app.
- Xóa tài khoản trong app (câu hỏi cũ 5): **chưa làm**; chỉ cần trước khi lên App Store.
- Đóng hẳn app iOS khi đang soạn `Bài mới`/`Sửa bài` (câu hỏi cũ 9): **mất bài như tải lại trang web**.
- Thông báo đến khi đang mở app: **vẫn hiện banner**; bấm vào thông báo mở đúng tab như trên web.
- Bản build TestFlight hết hạn (90 ngày): **thành viên dùng web cho đến bản mới**.
- App iOS dùng cùng dự án Supabase chính thức (A2), cùng tên "Calis LVT", màu `#1D6A4F`, giao diện tiếng Việt (A3).

## Notes for the design (no action at the gate)

1. Data model: `push_subscriptions` has `endpoint text not null unique`, `p256dh`, `auth` not null (`20261128000800_notifications.sql:4-11`); APNs devices need a kind/token column and an environment (Xcode builds use the APNs sandbox, TestFlight uses production). `subscribe_push` moves an endpoint to the new user on conflict; the APNs upsert should do the same for a shared iPhone.
2. `send-push` loops per subscription and treats 404/410 as gone (`deliver.ts:45`). APNs reports gone as 410 `Unregistered` and 400 `BadDeviceToken`; it needs an ES256 JWT from a `.p8` key (Supabase secret) over HTTP/2. Verify HTTP/2 from the Supabase Edge Runtime early; it is the main technical risk of Q6.
3. Delivery claims a row before sending (`claim_notifications`), so a non-gone failure is not retried; that is "at most once" and stays so for APNs.
4. Google on iOS: the native Google Sign-In SDK plus `signInWithIdToken` (needs an iOS OAuth client ID added to Supabase's Google "Authorized Client IDs", and nonce handling), or `signInWithOAuth` through `ASWebAuthenticationSession` with a custom-scheme redirect added to Supabase's redirect allow list. Both keep the same Google `sub`, so the same Supabase user; no email linking is involved (`google-account-linking.md`). Check the Google OAuth consent screen is published (not "Testing"), or only listed test users can sign in.
5. Manual operations (enrol, App ID and bundle ID, APNs key, App Store Connect record, testers, redirect URLs, export compliance `ITSAppUsesNonExemptEncryption = NO`) go in order into `design.md` and the README, as `google-account-linking.md` did.
6. If Q1 is (a): iOS may discard a backgrounded WKWebView's content process, which reloads the page and drops an unsaved workout; the scenario "Leaving the iOS app for a moment keeps the unsaved workout" needs a design answer (or the default above extended).
7. Cross-client scenarios ("Day completed on iOS shows on the web", "Signing out on iOS keeps the web signed in", every APNs delivery and the TestFlight install) are manual checks `M<n>`; the database part (APNs device rows, enqueue with mixed devices) is testable on PGlite.
8. `privacy.html` speaks of the website and Web Push only (`:42`); App Store Connect asks for a privacy policy URL for external testing and the App Store. Add an iOS line if Q3 is not (a).
9. A demo group for Apple's reviewer (only if Q3 is b–d) is possible in the same project: memberships are per group and `hand_over_leader` refuses a member of another group (`20261128002000_leader_handover.sql:12`).

## Gate 1 outcome (2026-12-20)

**BR approved by the stakeholder ("Duyệt BR").** Answers to the questions the PO added after the review:
- **Q8 (review rejection):** nộp Google-only; nếu Beta App Review từ chối thì chuyển nhóm sang TestFlight nội bộ và lên một thay đổi sau cho Sign in with Apple và xóa tài khoản trong app. BR: proposal Why, risks R1–R3.
- **Q9 (demo group data):** giữ dữ liệu thử hiện tại, gồm tên thật của thành viên và tên nhóm thật; the stakeholder was told Apple's reviewers will see them and confirmed. BR: proposal Why and open risk R5 (switch to made-up names before any App Store submission).

