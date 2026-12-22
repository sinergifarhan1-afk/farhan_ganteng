import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/", wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.evaluate("() => { window.__cover = document.querySelector('.rgt-cover'); }")
    res = pg.evaluate("""async () => {
      const out = []; const wait = ms => new Promise(r => setTimeout(r, ms));
      for (const h of ['#/produk', '#/kategori', '#/', '#/produk']) {
        const t0 = performance.now(); let longest = 0;
        const po = new PerformanceObserver(l => l.getEntries().forEach(e => longest = Math.max(longest, e.duration))); try { po.observe({type:'longtask'}); } catch(e) {}
        location.hash = h; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const t1 = performance.now(); const mid = document.querySelectorAll('.rgt-store .rgt-body').length;
        await wait(400); po.disconnect();
        out.push({to: h, frame_ms: Math.round(t1 - t0), longtask: Math.round(longest), sameCover: document.querySelector('.rgt-cover') === window.__cover,
          bodiesMid: mid, bodiesAfter: document.querySelectorAll('.rgt-store .rgt-body').length,
          tab: document.querySelector('.rgt-tabs').dataset.tab, on: document.querySelector('.rgt-tabs a.on').textContent,
          hscroll: document.documentElement.scrollWidth > innerWidth});
      }
      return out; }""")
    for r in res: print(r)
    # scroll memory
    def go(h): pg.evaluate(f"() => location.hash='{h}'"); pg.wait_for_timeout(450); return pg.evaluate("() => Math.round(scrollY)")
    go('#/'); pg.evaluate("() => scrollTo(0, 1400)"); pg.wait_for_timeout(200)
    print("toko@1400 -> produk", go('#/produk'))
    pg.evaluate("() => scrollTo(0, 2200)"); pg.wait_for_timeout(200)
    print("produk@2200 -> kategori", go('#/kategori'), "-> toko", go('#/'), "-> produk", go('#/produk'))
    pg.evaluate("() => scrollTo(0, 0)"); pg.wait_for_timeout(200); print("top -> kategori", go('#/kategori'))
    # swipe left on body
    go('#/'); pg.evaluate("() => scrollTo(0, 700)"); pg.wait_for_timeout(200)
    def swipe(x0,x1,steps=8,y=600):
        cdp=ctx.new_cdp_session(pg)
        cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":x0,"y":y}]})
        for i in range(1,steps+1):
            cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":x0+(x1-x0)*i/steps,"y":y}]}); pg.wait_for_timeout(16)
        mid = pg.evaluate("() => document.querySelector('.rgt-store > .rgt-body').style.transform")
        cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]}); pg.wait_for_timeout(450)
        return mid, pg.evaluate("() => location.hash")
    print("swipe left 200:", swipe(320,120))
    print("swipe small 40 slow:", swipe(300,260,steps=20))
    print("swipe right 200:", swipe(80,280))
    print("errors:", errs)
    ctx.close(); b.close()
