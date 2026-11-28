---
type: Reference
title: UI spec — type scale, colours, touch targets, spacing
description: The single source for typography, colour tokens, tap-target sizes and spacing used by the Calis web app and, later, the iOS app.
status: stable
tags: [design-system, css, accessibility]
---

# UI spec

Applied to `prototype/index.html` on 2026-11-28. The production web app (`apps/web/src/shared/styles/tokens.css`) must use these tokens and nothing else.

## 1. Type scale

One scale for the whole app. Montserrat (M) for headings and numbers, Be Vietnam Pro (B) for running text. **The smallest text is 11px.**

| Token | Size / line height | Weight · font | Used for | Example |
|---|---|---|---|---|
| `--fs-display` | 48 / 52 | 800 · M | One hero number per screen | Strength score `1,16`, streak `23` |
| `--fs-h1` | 26 / 32 | 800 · M | Screen title | `Chào Leo` |
| `--fs-metric` | 28 / 32 | 800 · M | Metric values | `41 rep`, `69,2 kg` |
| `--fs-h2` | 18 / 24 | 800 · M | Card title, sentence case | `Bài hôm nay` |
| `--fs-title` | 16 / 20 | 800 · M | Row title, session line, doses | `18:00 · Tập chung`, `4 × 12s` |
| `--fs-body` | 15 / 22 | 400–600 · B | Body text, exercise names | `Muscle-up negative` |
| `--fs-small` | 13 / 18 | 400–600 · B | Secondary lines, notes | `4 công viên · 2 tự tập` |
| `--fs-label` | 12 / 16 | 700 · B · UPPERCASE | Section labels, field labels | `NHÓM NÂNG CAO` |
| `--fs-caption` | 11 / 14 | 700 · B | Weekday letters, nav labels, badges (minimum) | `T2 · NAY · THÊM` |

Rules:
- Every `font-size` uses a token; no `rem`/`px` literals, no inline `style="font-size:…"`, no per-element heading overrides.
- Values below 11px (`.55rem`, `.6rem`, …) are not allowed anywhere, including the bottom navigation on screens under 380px.

## 2. Colour tokens (light · dark)

| Token | Light | Dark | Meaning |
|---|---|---|---|
| `--bg` | `#EDF0EB` | `#0E1311` | Page |
| `--surface` | `#FFFFFF` | `#161D19` | Cards |
| `--surface-2` | `#E2E7E0` | `#1F2823` | Tracks, inset blocks |
| `--line` | `#D0D8CF` | `#2B3630` | Borders, dividers |
| `--fg` | `#15201B` | `#E5EBE7` | Text |
| `--muted` | `#58665F` | `#97A59D` | Secondary text |
| `--accent` | `#1D6A4F` | `#5BC598` | Primary action, selected state, park sessions |
| `--accent-soft` | `#D5E8DD` | `#1C3A2D` | Selected backgrounds |
| `--flame` | `#A84412` | `#FF8A50` | Needs attention: streak, reminders, unassigned days, check-in |
| `--flame-soft` | `#FAE2D5` | `#3B2318` | Attention backgrounds |
| `--good` | `#176A40` | `#5BC598` | Done, passed |
| `--danger` | `#A02C22` | `#F07468` | Destructive, failed |

Colour encodes state, never role. Orange appears only when something needs attention.

## 3. Touch targets

| Element | Minimum height | Radius |
|---|---|---|
| Primary button `.btn.pri` | 52px | 12px |
| Check-in `.btn.flame`, secondary `.btn` | 48px | 12px |
| Small button `.btn.sm`, chips, segmented controls, selects, inputs, list rows, day cells | 44px | — |
| Reaction `.react` | 40px (gap 8px) | pill |
| Workout row `.ex` | 56px, checkbox 24px | — |
| Settings row `.menu-row` | 56px | — |

- Everything tappable is at least 44px tall (reactions 40px).
- Adjacent buttons are at least 8px apart.
- Native `<select>` is redrawn (`appearance: none`) because Safari ignores its height otherwise.

## 4. Spacing and radius

| Token | Value | Use |
|---|---|---|
| `--sp-1` | 4px | Icon ↔ text |
| `--sp-2` | 8px | Between buttons |
| `--sp-3` | 12px | Inside cards |
| `--sp-4` | 16px | Screen gutter, between cards |
| `--sp-6` | 24px | Between large sections |
| `--r-sm` | 8px | Small elements |
| `--r-btn` | 12px | Buttons |
| `--r-card` | 14px | Cards |
| `--r-pill` | 999px | Pills, chips, avatars |

## 5. Content rules

- **Metric names are English** (Body Weight, Waist, Max Pull-ups, Max Push-ups, Max Dips, Plank, Dead Hang, Chest, Arm, Resting HR, Waist-to-Height, Strength Score). Descriptions and interface labels stay Vietnamese.
- **Group cover** is an 88px strip: at most 5 avatars plus `+n`, member count, one small button.
- **Profile tab** ends with a list of 56px rows (`Ngày tập`, `Tất cả chỉ số`, `Huy hiệu`, `Quyền riêng tư và cài đặt`) that expand in place.

## 6. Verification

- `swift scripts/ui_audit.swift demo/index.html <out>`: overflow, WCAG AA contrast, JS errors, blank screens at 320–1280px, light and dark.
- Size probe (run during the rewrite): no visible text under 11px and no tappable element under 44px (reactions 40px) on every tab, including leader screens.
