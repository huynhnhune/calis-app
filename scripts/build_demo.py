#!/usr/bin/env python3
"""Package the prototype as a standalone HTML page for GitHub Pages.

prototype/index.html is written for Claude Artifacts, which add <!doctype>, <head>,
charset and viewport at render time. This script adds them so the page renders
correctly when opened directly in a browser or served from GitHub Pages.

Run from the calis-app folder:  python3 scripts/build_demo.py
Output: demo/index.html
"""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "prototype" / "index.html"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=ROOT / "demo" / "index.html")
out = parser.parse_args().output

HEAD = """<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="robots" content="noindex">
<style>
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;font-size:14px}
img{max-width:100%}
[hidden]{display:none!important}
</style>
"""

src = SRC.read_text(encoding="utf-8")
split_at = src.index('<header class="top">')
head_part, body_part = src[:split_at], src[split_at:]

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(HEAD + head_part + "</head>\n<body>\n" + body_part + "\n</body>\n</html>\n", encoding="utf-8")
print(f"Built {out} ({out.stat().st_size // 1024} KB)")
