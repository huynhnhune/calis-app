// UI size probe: walks every tab as a member and as the leader and reports
// visible text under 11px and tappable elements under 44px (reactions: 40px).
// Run: swift scripts/ui_size_probe.swift demo/index.html   (spec: docs/ui-spec.md)
import AppKit
import WebKit
let page = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
func spin(_ s: Double){ RunLoop.main.run(until: Date().addingTimeInterval(s)) }
final class D: NSObject, WKNavigationDelegate { var ok=false; func webView(_ w: WKWebView, didFinish n: WKNavigation!){ ok=true } }
let wv=WKWebView(frame:NSRect(x:0,y:0,width:375,height:800)); let d=D(); wv.navigationDelegate=d
wv.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
while !d.ok { spin(0.05) }; spin(0.4); d.ok=false
wv.evaluateJavaScript("try{localStorage.clear()}catch(e){};location.reload()"){_,_ in}
while !d.ok { spin(0.05) }; spin(0.6)
let measure = """
(()=>{const small=new Map(),low=new Map();
 const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n;(n=w.nextNode());){if(!n.textContent.trim())continue;const e=n.parentElement;if(!vis(e))continue;const f=parseFloat(getComputedStyle(e).fontSize);if(f<11){const k=e.tagName.toLowerCase()+'.'+[...e.classList].join('.')+' '+f+'px';small.set(k,(small.get(k)||0)+1)}}
 document.querySelectorAll('button,a[href],select,input:not([type=checkbox]):not([type=file]),summary,[data-act]').forEach(e=>{if(!vis(e)||e.closest('[hidden]'))return;if(e.classList.contains('cel-card')||e.classList.contains('celebrate'))return;const h=e.getBoundingClientRect().height,min=e.classList.contains('react')?40:44;if(h<min-0.5){const k=e.tagName.toLowerCase()+'.'+[...e.classList].join('.')+' '+Math.round(h)+'px';low.set(k,(low.get(k)||0)+1)}});
 return JSON.stringify({small:[...small],low:[...low]})})()
"""
let screens=["#today","#schedule","#feed","#challenge","#album","#me"]
let leader=["#assign","#lessons"]
func run(_ js:String,_ name:String){ wv.evaluateJavaScript(js){_,_ in}; spin(0.8); var out=""; var ok=false
  wv.evaluateJavaScript(measure){r,_ in out=(r as? String) ?? "?"; ok=true}; while !ok { spin(0.05) }; print(name, out) }
for h in screens { run("location.hash='\(h)'", h) }
run("const s=document.getElementById('me-select');s.value='phi';s.dispatchEvent(new Event('change',{bubbles:true}));location.hash='#assign'", "#assign(give)")
run("document.querySelector('[data-act=asub][data-v=team]').click()", "#assign(team)")
run("document.querySelector('[data-act=asub][data-v=lib]').click()", "#assign(lib)")
run("location.hash='#lessons'", "#lessons")
run("location.hash='#me';setTimeout(()=>document.querySelector('[data-act=meopen][data-id=days]').click(),100)", "#me(days open)")
