from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/", wait_until="networkidle")
    slug=pg.evaluate("() => { const D=JSON.parse(document.getElementById('rgt-data').textContent); const p=D.products.find(p=>p.price>0 && p.original>p.price) || D.products.find(p=>p.price>0); return p.slug }")
    pg.evaluate("s => location.hash='#/p/'+s", slug); pg.wait_for_timeout(1200)
    pg.evaluate("() => { const l=document.querySelector('.rgt-livepop'); if (l) l.style.display='none' }")
    pg.screenshot(path="/tmp/pd1.png", clip={"x":0,"y":360,"width":390,"height":200})
    print("timer", pg.inner_text(".rgt-pd-special .rgt-digits").replace("\n",""))
    print("errors", errs, pg.inner_text(".rgt-pd-special") if pg.query_selector(".rgt-pd-special") else "no special")
    b.close()
