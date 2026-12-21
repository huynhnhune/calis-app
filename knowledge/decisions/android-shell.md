---
type: "Decision"
title: "Android app is a Bubblewrap Trusted Web Activity; only its manifest is committed"
description: "Bubblewrap CLI 1.28.1 with its own JDK and Android SDK on the maintainer's machine; apps/android keeps only twa-manifest.json and the Gradle project is generated; target API 36; the status-bar icon comes from a monochrome PNG and sw.js stays unchanged."
status: "stable"
tags: [android, architecture, notifications, infrastructure]
---

# Android shell (SA, 2026-12-21)

Change `play-store-twa`. The stakeholder chose a Trusted Web Activity at Gate 1 ([android-app.md](android-app.md), A1). The contract is in the change's `design.md`.

## 1. Toolchain: Bubblewrap CLI, pinned, run by the maintainer

**Bubblewrap CLI `@bubblewrap/cli@1.28.1`, run through `npx`. It is not a dependency in any `package.json`.** It is Google's maintained generator for TWAs. On its first run it offers to install its own JDK and Android SDK command-line tools into `~/.bubblewrap`. These are free, take several GB, and sit outside the repo.

Pinning the version keeps the generated Gradle project the same from one build to the next. It also keeps the npm lockfile and `npm ci` for the team and CI free of an Android toolchain they never use.

Rejected:
- **A hand-written Gradle project with android-browser-helper.** More code to maintain, with no tests.
- **PWABuilder's web service.** A third-party service that uploads our manifest.
- **Capacitor, as on iOS.** It bundles the web build, so every web change needs an upload. That contradicts A1.

**`apps/android/` commits only `twa-manifest.json`; the Gradle project is generated, not committed.** `bubblewrap update --skipVersionUpgrade` rebuilds the whole project from that one file. The reasons:
- **The agents cannot build it.** The agent machines have no JDK (`java -version` fails), so the team could neither generate nor build a committed project, and it would go stale without review.
- **There is nothing to review in it.** Bubblewrap regenerates the project as boilerplate. The real choices (package, host, colours, fallback, notifications, icons, version) all live in `twa-manifest.json`, which tests can read.
- **The host is not known yet.** It is fixed only when the stakeholder gives the exact `*.pages.dev` address (Q3).

Costs:
- Generating the project fetches the icons and the web manifest over HTTPS from the live site. So this change must be deployed, which is asked first, before the first Android build.
- A Bubblewrap upgrade can change the generated project. The pin and the guide's "ship a new build" step control that.

This differs from iOS, where the Xcode project is committed: Capacitor's project holds hand-written Swift, and a TWA project holds none.

## 2. Target API level 36, minimum 24

Bubblewrap 1.28.1's template sets `compileSdkVersion 36` and `targetSdkVersion 36`. That meets Google Play's yearly target rule for new apps in force at this date (Android 16, API 36). `minSdkVersion` stays at Bubblewrap's floor, 24 (Android 7.0).

The rule moves every August. So the guide tells the maintainer to check Play Console's target API requirement before each upload, and to move to a newer pinned Bubblewrap when the rule passes 36.

## 3. Notification icon: monochrome PNG for the status bar, `sw.js` unchanged

With notification delegation (`enableNotifications: true`), Android shows the site's notifications as the Android app's. The status-bar small icon is the app's `ic_notification_icon`, which Bubblewrap generates from `monochromeIconUrl`. The site therefore serves `/icon-monochrome-512.png`: the artwork in white on a transparent background, without the green square. It is not listed in the web manifest, which keeps the icon set the BR approved.

`sw.js` keeps `icon: '/icon.svg'`. The BR keeps the web app's behaviour unchanged and does not list `sw.js` in its impact. The large icon on Android may not render from an SVG, so that is part of the phone check M11 and M13.

If the large icon is missing or broken there, a follow-up change switches `sw.js` to `icon: '/icon-192.png'` and adds a `badge`. That would change notifications on the web too, so it goes through its own BR.

Rejected: changing `sw.js` now, which reaches every web member without an approved scenario.
