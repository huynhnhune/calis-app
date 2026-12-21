---
type: "Decision"
title: "Android app through Google Play internal testing, web kept"
description: "The web app packaged as a Trusted Web Activity for Google Play's internal testing track, for the group only, plus install from Chrome. Gate 1 answered; BR approved 2026-12-21."
status: "stable"
tags: [android, distribution, infrastructure]
---

# Android app

**Stakeholder (2026-12-21):** "app có deploy đc cho android không", "bàn về việc đưa lên play store", then "(a) Chỉ cho 10 người trong nhóm, dùng Internal testing track hoặc cài PWA trực tiếp, không cần listing công khai. Nhưng nếu có thêm thành viên mới khoảng 12 người thì sao", and "tôi có tài khoản google cứ tiến hành các bước tiếp theo". Change `play-store-twa`.

**Settled by those words:** the group only (about 10, growing to about 12); Google Play internal testing or installing the web app from Chrome; no public store listing.

**Builds on:** [infrastructure.md](infrastructure.md) (Cloudflare Pages, zero monthly cost), [google-sign-in.md](google-sign-in.md) (Google only), [web-push.md](web-push.md), [member-invite.md](member-invite.md) (membership protects the data). The iOS app is a separate change (`ios-app-testflight`).

## Answered by the stakeholder at Gate 1 (2026-12-21)

Recommended option each, as worded by the SA in `openspec/changes/play-store-twa/spec-review.md`. The stakeholder approved the BR of change `play-store-twa` on 2026-12-21 ("Duyệt BR").

- Q1 merge order: `change/ios-app-testflight` merges into `main` first; `change/play-store-twa` is rebased on the new `main` before the SA's EA. That merge into `main` is a separate GATE 2 action and needs its own consent.
- Q2 signing: Play App Signing on; the stakeholder keeps the upload key and its password in a password manager plus one offline copy. A lost upload key is reset through Play support; the app keeps its identity.
- Q3 address: the current Cloudflare Pages `*.pages.dev` address, free. The stakeholder gives the exact address before deploy; it is fixed in the Android build.
- Q4 Play Console: the stakeholder registers, pays the one-time 25 USD, verifies his identity and an Android device, owns the account and adds each tester's Gmail (internal testing allows up to 100).
- Q5 package name: `vn.calislvt.app` (same string as the iOS identifier; separate stores, no conflict). Permanent after the first upload.
- Q6 fallback: test on one phone before inviting anyone; a failing part (Google sign-in or notifications) is used through the web version; no WebView fallback, so a phone without Chrome opens the app in a browser with an address bar.

## Assumptions confirmed (2026-12-21)

- A1. Trusted Web Activity packaging: live web app, no rebuild per web change; no offline use, needs Chrome.
- A2. The privacy page adds, after the iOS sentence: "Bản Android được cài qua chương trình thử nghiệm nội bộ của Google Play, chỉ dành cho thành viên trong nhóm."
- A3. No network: as Chrome shows today, no offline page.
- A4. Both installs on one phone: the guide advises keeping one.

## Rules already in the BR

No tester is invited, and the change is not done, until the deployed asset links file holds the Play app-signing SHA-256 (it exists only after the first upload). Play's "12 testers for 14 days" rule is for production access only and is out of scope.
