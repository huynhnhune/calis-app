# FB-4 · Native glue, icons, privacy page
Dev: dev-3 · QE: qe-2 · Wave: 1 · Lane: [ios] (`apps/ios/`; also `apps/web/public/privacy.html` and its test) · Tasks: 4.1, 4.2, 4.3, 4.4 · Depends on: FB-1

## Goal
Turn the generated Capacitor iOS project into the Calis LVT app (plugin glue, push entitlement, plist, bundle id, icons) and update the privacy page.

## Scenarios (test names, exact)
- `Privacy page mentions the iOS app and its notification token` (specs/ios-app/spec.md) · new — `apps/web/src/shared/privacy.test.ts`
- The native edits have no automated scenario test; they are covered by the simulator build and by manual checks M3–M9 (not yours).

## Contract (copied from design.md)
Edits to the generated project `apps/ios/ios/` (FB-1 created it). Paths below are under `apps/ios/ios/App/`.

- `App/CapacitorView.swift`: `makeUIViewController` returns `MainViewController()`. Append to the same file (so `project.pbxproj` needs no new file references):
  ```swift
  import AuthenticationServices

  class MainViewController: CAPBridgeViewController {
      override open func capacitorDidLoad() { bridge?.registerPluginInstance(CalisNativePlugin()) }
  }

  @objc(CalisNativePlugin)
  public class CalisNativePlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
      public let identifier = "CalisNativePlugin"
      public let jsName = "CalisNative"
      public let pluginMethods: [CAPPluginMethod] = [
          CAPPluginMethod(name: "webAuth", returnType: CAPPluginReturnPromise),
          CAPPluginMethod(name: "info", returnType: CAPPluginReturnPromise),
      ]
      private var session: ASWebAuthenticationSession?

      @objc func webAuth(_ call: CAPPluginCall) {
          guard let raw = call.getString("url"), let url = URL(string: raw), let scheme = call.getString("callbackScheme") else {
              call.reject("bad arguments"); return
          }
          DispatchQueue.main.async {
              let session = ASWebAuthenticationSession(url: url, callbackURLScheme: scheme) { [weak self] callback, error in
                  self?.session = nil
                  if let callback = callback { call.resolve(["url": callback.absoluteString]) }
                  else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin { call.reject("sign-in cancelled", "CANCELLED") }
                  else { call.reject(error?.localizedDescription ?? "sign-in failed") }
              }
              session.presentationContextProvider = self
              session.prefersEphemeralWebBrowserSession = false
              self.session = session
              if !session.start() { self.session = nil; call.reject("sign-in could not start") }
          }
      }

      @objc func info(_ call: CAPPluginCall) {
          call.resolve(["apnsEnvironment": Bundle.main.object(forInfoDictionaryKey: "CalisApnsEnvironment") as? String ?? "production"])
      }

      public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
          bridge?.webView?.window ?? ASPresentationAnchor()
      }
  }
  ```
  (If the generated file does not import `Capacitor`, add `import Capacitor` at the top. Do not change anything else in it.)
- `App/AppDelegate.swift`: add to `AppDelegate`
  ```swift
  func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
      NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
  }
  func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
      NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
  }
  ```
- **new** `App/App.entitlements`: `<key>aps-environment</key><string>development</string>` inside the standard plist/dict.
- `App/Info.plist`:
  - `CFBundleDevelopmentRegion` = `vi`; `CFBundleDisplayName` = `Calis LVT`.
  - `UISupportedInterfaceOrientations` = Portrait only (`UIInterfaceOrientationPortrait`).
  - Add `NSCameraUsageDescription` = `Chụp ảnh để đăng lên nhóm hoặc thử thách.`
  - Add `NSPhotoLibraryUsageDescription` = `Chọn ảnh để đăng lên nhóm hoặc thử thách.`
  - Add `ITSAppUsesNonExemptEncryption` = `false`.
  - Add `CalisApnsEnvironment` = `$(APNS_ENVIRONMENT)`.
- `App.xcodeproj/project.pbxproj`:
  - Every `IPHONEOS_DEPLOYMENT_TARGET = 16.0;` → `16.4;`.
  - In the two target build configurations (the blocks containing `INFOPLIST_FILE = App/Info.plist;`): `PRODUCT_BUNDLE_IDENTIFIER = vn.calislvt.app;`, `TARGETED_DEVICE_FAMILY = 1;`, `MARKETING_VERSION = 0.5.2;`, add `CODE_SIGN_ENTITLEMENTS = App/App.entitlements;`, add `APNS_ENVIRONMENT = sandbox;` in the Debug block and `APNS_ENVIRONMENT = production;` in the Release block.
  - The entitlements file needs no `PBXFileReference` (it is referenced through the build setting); do not hand-edit anything else in `project.pbxproj`.
- Icons: **new** `apps/ios/scripts/icons.mjs` (Playwright's Chromium, already installed for e2e) renders `apps/web/public/icon.svg`:
  - at 1024×1024 on `#1D6A4F`, without alpha, to `App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`;
  - at 512×512, centred on a 2732×2732 `#EDF0EB` canvas, to the three `Splash.imageset/splash-2732x2732*.png` files (keep their existing file names).
  The PNGs are generated from the one source and committed. Run via `npm run icons -w @calis/ios`.

Privacy page `apps/web/public/privacy.html`:
- Intro paragraph: after `…chỉ người có mã mời của nhóm mới vào được.` add ` Ứng dụng có bản web và bản iPhone, cài qua TestFlight của Apple.`
- List "Thông tin bạn nhập trong ứng dụng": after the push item add `<li>Trên app iPhone: mã thông báo của iPhone (device token) chỉ được lưu khi bạn bật thông báo trong app, để gửi thông báo đến iPhone đó. Tắt thông báo hoặc đăng xuất trong app sẽ xóa mã này.</li>`
- "Nơi lưu trữ": append ` Thông báo đến iPhone được gửi qua dịch vụ Apple Push Notification của Apple.`

## Files
Create: `apps/ios/ios/App/App/App.entitlements`, `apps/ios/scripts/icons.mjs`, `apps/web/src/shared/privacy.test.ts`
Edit: `apps/ios/ios/App/App/CapacitorView.swift`, `apps/ios/ios/App/App/AppDelegate.swift`, `apps/ios/ios/App/App/Info.plist`, `apps/ios/ios/App/App.xcodeproj/project.pbxproj`, the generated PNGs under `apps/ios/ios/App/App/Assets.xcassets/`, `apps/web/public/privacy.html`
Touch nothing else.
Before editing, confirm the exact paths with `git ls-files apps/ios | grep -E "CapacitorView|AppDelegate|Info.plist|pbxproj|Assets.xcassets"`: the template layout can differ from the paths written above (for example `ios/App/App/` vs `ios/App/CapApp-SPM/`). If a file named above is missing, stop and report `blocked` with the output.

## Pattern to follow
- The Capacitor template files themselves: keep their style, add only the lines above.
- `apps/web/e2e/visual-parity.spec.ts`: how Playwright's Chromium is launched and a page screenshot taken (copy the import and launch lines; `icons.mjs` is plain Node ESM, no test runner).
- `apps/web/public/privacy.html`: the surrounding sentences, list and heading markup.

## Test setup
`apps/web/src/shared/privacy.test.ts`: no mocks. Header `// spec: ios-app (Privacy page names the iOS app) — change ios-app-testflight`. `readFileSync(resolve(process.cwd(), 'public/privacy.html'), 'utf8')` with `import { resolve } from 'node:path'` (under jsdom `import.meta.url` is an http URL, so `fileURLToPath(new URL(…, import.meta.url))` throws "The URL must be of scheme file"; `npm test -w @calis/web` runs with cwd `apps/web`, checked 2026-12-20). Test name `Privacy page mentions the iOS app and its notification token`: the file contains `TestFlight`, `mã thông báo của iPhone (device token) chỉ được lưu khi bạn bật thông báo trong app` and `đăng xuất trong app sẽ xóa mã này` (and the Apple Push Notification sentence).

## Steps
1. Write `privacy.test.ts`; run it and see it fail. Commit: `test(FB-4): privacy page names the iOS app`
2. Edit `privacy.html`; run the test green. Edit the native files, write `icons.mjs`, run `npm run icons -w @calis/ios`, then `npm run sync -w @calis/ios && npm run build:sim -w @calis/ios` (needs `apps/web/.env.ios.local` with `VITE_SUPABASE_URL=https://x.supabase.co` and `VITE_SUPABASE_ANON_KEY=k`; create it as a throwaway, never commit it). Commit: `feat(FB-4): iOS native glue, icons and privacy text`

## Commands
Test: `npm test -w @calis/web -- src/shared/privacy.test.ts` · Type check: `npm run typecheck`
Also: `npm run icons -w @calis/ios` then `npm run sync -w @calis/ios && npm run build:sim -w @calis/ios` (must exit 0)

## Reach (screens)
No app screen changes. The privacy page: `npm start`, open `http://localhost:5173/privacy.html`.

## Acceptance (QE checks each line)
- [ ] `npm test -w @calis/web -- src/shared/privacy.test.ts` is green; test name exact; header present.
- [ ] `npm run build:sim -w @calis/ios` exits 0 after `npm run sync -w @calis/ios`.
- [ ] `grep -n "IPHONEOS_DEPLOYMENT_TARGET" apps/ios/ios/App/App.xcodeproj/project.pbxproj` shows only `16.4`; `grep -n "PRODUCT_BUNDLE_IDENTIFIER" …` shows `vn.calislvt.app` in both app configurations; `TARGETED_DEVICE_FAMILY = 1;`, `MARKETING_VERSION = 0.5.2;`, `CODE_SIGN_ENTITLEMENTS = App/App.entitlements;` present; `APNS_ENVIRONMENT = sandbox;` in Debug and `production` in Release (read the two blocks).
- [ ] After a build, the built `Info.plist` has `CalisApnsEnvironment` = `sandbox` (Debug): `plutil -p` on the `.app`'s `Info.plist` under `~/Library/Developer/Xcode/DerivedData/App-*/Build/Products/Debug-iphonesimulator/App.app/Info.plist`.
- [ ] `plutil -lint apps/ios/ios/App/App/Info.plist apps/ios/ios/App/App/App.entitlements` prints OK for both; the plist has the camera and photo strings exactly as the contract, `UISupportedInterfaceOrientations` has only portrait, `ITSAppUsesNonExemptEncryption` is false.
- [ ] `file apps/ios/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` says `1024 x 1024` and no alpha (`sips -g hasAlpha` prints `no`); each `Splash.imageset/*.png` is `2732 x 2732`. Open the icon image and look at it: a green square with the logo, no transparent corners.
- [ ] `git status` shows no `public/`, `capacitor.config.json` or `.env.ios.local` staged; `git diff --stat` lists only files under Files.
- [ ] Privacy page (qe-2): open `/privacy.html` at 360px and 768px, light and dark: the three new sentences are visible and the list renders as a list; no horizontal scroll (`document.documentElement.scrollWidth <= window.innerWidth`).
- [ ] Web unchanged otherwise: `npm test -w @calis/web -- src/shared` has no new failure.

## Rules that apply
- Edit only what the contract lists. No new Swift files (so `project.pbxproj` needs no file references).
- The bundle id `vn.calislvt.app` is permanent once the App ID exists.
- Manual checks not owned by you: M3 (sign-in sheet), M6 (small iPhone), M7–M9 (push). The simulator build is your proof.
