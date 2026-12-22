import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, record_video_dir="/tmp/tabvid", record_video_size={"width":390,"height":844})
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); pg.goto("http://localhost:3000/", wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const l=document.querySelector('.rgt-livepop'); if (l) l.style.display='none' }")
    res = pg.evaluate("""async () => {
      const out = []; const wait = ms => new Promise(r => setTimeout(r, ms));
      for (const h of ['#/produk', '#/kategori', '#/', '#/produk']) {
        const imgsBefore = performance.getEntriesByType('resource').filter(e => e.initiatorType==='img').length;
        const t0 = performance.now(); let longest = 0;
        const po = new PerformanceObserver(l => l.getEntries().forEach(e => longest = Math.max(longest, e.duration))); try { po.observe({type:'longtask', buffered:false}); } catch(e) {}
        location.hash = h; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const t1 = performance.now(); await wait(700); po.disconnect();
        out.push({to: h, frame_ms: Math.round(t1 - t0), longtask_ms: Math.round(longest), scrollY: Math.round(scrollY), nodes: document.querySelectorAll('#rgt-app *').length, imgsReq: performance.getEntriesByType('resource').filter(e => e.initiatorType==='img').length - imgsBefore});
      }
      return out; }""")
    print(json.dumps(res))
    # scrolled case
    pg.evaluate("() => { location.hash='#/'; }"); pg.wait_for_timeout(500); pg.mouse.wheel(0, 900); pg.wait_for_timeout(500)
    y0 = pg.evaluate("() => scrollY"); pg.evaluate("() => location.hash='#/produk'"); pg.wait_for_timeout(600); y1 = pg.evaluate("() => scrollY")
    print("scroll before/after tab switch when scrolled:", y0, y1)
    ctx.close(); b.close()
