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
- Published demo: https://huynhnhune.github.io/calis-demo/ (tags `v3`, `v4`).
- Checks: `scripts/ui_audit.swift` (overflow, contrast, JS errors, blank screens) and `scripts/ui_size_probe.swift` (11px text, 44px targets).

The prototype is the behavioural reference for the baseline specs in `openspec/specs/`.
