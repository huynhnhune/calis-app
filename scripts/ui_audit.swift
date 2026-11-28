// UI audit for the demo using WebKit: JS errors, blank screens, horizontal overflow,
// text contrast (WCAG AA), and full-page screenshots per screen/size/theme.
// Run: swift scripts/ui_audit.swift demo/index.html <output-dir>
import AppKit
import WebKit

let args = CommandLine.arguments
let page = URL(fileURLWithPath: args.count > 1 ? args[1] : "demo/index.html").standardizedFileURL
let outDir = URL(fileURLWithPath: args.count > 2 ? args[2] : "ui-audit", isDirectory: true)
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

func spin(_ seconds: Double) { RunLoop.main.run(until: Date().addingTimeInterval(seconds)) }

// Runs inside the page and returns the findings as JSON.
let auditJS = """
(() => {
  const W = innerWidth, out = {errors: (window.__errs||[]).slice(0,5), overflow: [], contrast: [], docWidth: document.documentElement.scrollWidth, width: W};
  const path = el => { const p = []; for (let e = el; e && e !== document.body && p.length < 4; e = e.parentElement) {
      p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].slice(0,2).join('.') : '')); } return p.join(' > '); };
  const scroller = el => { for (let e = el.parentElement; e; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if ((r.right > W + 1 || r.left < -1) && !scroller(el) && getComputedStyle(el).position !== 'fixed')
      out.overflow.push(path(el) + ` [${Math.round(r.left)}..${Math.round(r.right)}]`);
  }
  const rgb = s => { const m = s.match(/[\\d.]+/g); return m ? m.map(Number) : [0,0,0,0]; };
  const lum = ([r,g,b]) => { const f = c => { c /= 255; return c <= .03928 ? c/12.92 : Math.pow((c+.055)/1.055, 2.4); }; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length < 4 || c[3] > .5) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement, cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    if (parseFloat(cs.opacity) < .6) continue;
    const fg = rgb(cs.color), bg = bgOf(el), L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
    const big = parseFloat(cs.fontSize) >= 18.6 || (parseFloat(cs.fontSize) >= 14 && parseInt(cs.fontWeight) >= 700);
    const need = el.closest('button:disabled, .past, .rest, .future') ? 0 : (big ? 3 : 4.5);
    if (ratio < need) { const k = path(el) + ' "' + t.slice(0,24) + '" ' + ratio.toFixed(2); if (!seen.has(k)) { seen.add(k); out.contrast.push(k); } }
  }
  if (!document.getElementById('view') || !document.getElementById('view').children.length) out.errors.push('Blank screen: #view has no content'); out.overflow = out.overflow.slice(0, 12); out.contrast = out.contrast.slice(0, 15);
  return JSON.stringify(out);
})()
"""

final class Runner: NSObject, WKNavigationDelegate {
    var loaded = false
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { loaded = true }
}

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)

struct Screen { let name: String; let setup: String }
let screens: [Screen] = [
    .init(name: "lich", setup: "location.hash='#today'"),
    .init(name: "lich-dacheckin", setup: "location.hash='#today';setTimeout(()=>{const b=document.querySelector('[data-act=setmode][data-v=park]');b&&b.click()},200)"),
    .init(name: "hoanthanh", setup: "location.hash='#today';setTimeout(()=>{document.querySelector('[data-act=setmode][data-v=self]').click();const tick=()=>{const i=document.querySelector('input[data-act=check]:not(:checked)');if(i){i.click();setTimeout(tick,40)}else{const b=document.querySelector('[data-act=complete]');b&&b.click()}};setTimeout(tick,100)},100)"),
    .init(name: "nhom", setup: "location.hash='#feed'"),
    .init(name: "challenge", setup: "location.hash='#challenge';setTimeout(()=>{const b=document.querySelector('[data-act=openc]');b&&b.click()},200)"),
    .init(name: "toi", setup: "location.hash='#me'"),
    .init(name: "tapchung", setup: "location.hash='#schedule'"),
    .init(name: "giaobai", setup: "const s=document.getElementById('me-select');s.value='phi';s.dispatchEvent(new Event('change',{bubbles:true}));location.hash='#assign'"),
    .init(name: "hosothanhvien", setup: "const s=document.getElementById('me-select');s.value='phi';s.dispatchEvent(new Event('change',{bubbles:true}));location.hash='#assign';setTimeout(()=>{document.querySelector('[data-act=asub][data-v=team]').click();setTimeout(()=>{document.querySelector('[data-act=viewmem][data-id=dong]').click()},120)},150)"),
    .init(name: "thuvien", setup: "const s=document.getElementById('me-select');s.value='phi';s.dispatchEvent(new Event('change',{bubbles:true}));location.hash='#lessons'"),
]
let widths = [320, 375, 430, 768, 1280]
let themes = ["light", "dark"]

var report: [String] = []
let runner = Runner()

for theme in themes {
    for width in widths {
        for sc in screens {
            let cfg = WKWebViewConfiguration()
            cfg.userContentController.addUserScript(WKUserScript(source: "window.__errs=[];window.addEventListener('error',e=>window.__errs.push(String(e.message)+' @'+e.lineno));", injectionTime: .atDocumentStart, forMainFrameOnly: true))
            let wv = WKWebView(frame: NSRect(x: 0, y: 0, width: width, height: 900), configuration: cfg)
            wv.appearance = NSAppearance(named: theme == "dark" ? .darkAqua : .aqua)
            wv.navigationDelegate = runner
            runner.loaded = false
            wv.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
            let t0 = Date(); while !runner.loaded && Date().timeIntervalSince(t0) < 15 { spin(0.05) }
            spin(0.6)
            wv.evaluateJavaScript("try{localStorage.clear()}catch(e){};location.reload()") { _, _ in }
            runner.loaded = false
            let t1 = Date(); while !runner.loaded && Date().timeIntervalSince(t1) < 15 { spin(0.05) }
            spin(0.6)
            wv.evaluateJavaScript(sc.setup) { _, _ in }
            spin(0.9)
            var json = ""
            var done = false
            wv.evaluateJavaScript(auditJS) { r, e in json = (r as? String) ?? "{\"error\":\"\(e.map { "\($0)" } ?? "?")\"}"; done = true }
            while !done { spin(0.05) }
            report.append("\(theme)\t\(width)\t\(sc.name)\t\(json)")
            // full-page screenshots
            if [320, 390, 430, 1280].contains(width) || width == 375 {
                var h: CGFloat = 900; var gotH = false
                wv.evaluateJavaScript("document.documentElement.scrollHeight") { r, _ in h = CGFloat((r as? Double) ?? 900); gotH = true }
                while !gotH { spin(0.05) }
                wv.setFrameSize(NSSize(width: CGFloat(width), height: min(h, 6000)))
                spin(0.4)
                let snap = WKSnapshotConfiguration()
                var img: NSImage?; var snapped = false
                wv.takeSnapshot(with: snap) { i, _ in img = i; snapped = true }
                while !snapped { spin(0.05) }
                if let img, let tiff = img.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
                   let png = rep.representation(using: .png, properties: [:]) {
                    try? png.write(to: outDir.appendingPathComponent("\(sc.name)-\(width)-\(theme).png"))
                }
            }
        }
    }
}
try? report.joined(separator: "\n").write(to: outDir.appendingPathComponent("report.tsv"), atomically: true, encoding: .utf8)
print("Done: \(report.count) checks -> \(outDir.path)")
