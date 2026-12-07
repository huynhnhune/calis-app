---
type: "Reference"
title: "Prototype and demo releases"
description: "Where the reviewed prototype lives."
status: "stable"
tags: [reference]
---

# Prototype

- Source: `prototype/index.html` (single file, sample data, browser storage only).
- Standalone build: `python3 scripts/build_demo.py` → `demo/index.html`.
- Published demo: https://huynhnhune.github.io/calis-demo/ (tags `v3`, `v4`, `v5`). v5 (2026-12-08) is the prototype of calis-app 0.5.1. To publish: copy `demo/index.html` to the root of the `calis-demo` repo, commit, tag `vN` ("App demo vN") and push `main` with the tag; GitHub Pages serves `main`.
- Checks: `scripts/ui_audit.swift` (overflow, contrast, JS errors, blank screens) and `scripts/ui_size_probe.swift` (11px text, 44px targets).

The prototype is the behavioural reference for the baseline specs in `openspec/specs/`.
