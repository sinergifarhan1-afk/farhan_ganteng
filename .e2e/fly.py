from playwright.sync_api import sync_playwright
B="http://localhost:3000"
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=1)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/", wait_until="networkidle")
    slug=pg.evaluate("() => JSON.parse(document.getElementById('rgt-data').textContent).products.find(p => p.price > 0).slug")
    pg.evaluate("s => location.hash='#/p/'+s", slug); pg.wait_for_timeout(800)
    pg.click("[data-pd-sheet='cart']"); pg.wait_for_timeout(500)
    go=pg.query_selector("[data-pd-go]")
    if go: go.click()
    pg.evaluate("() => document.getAnimations().forEach(a => a.pause())")
    for i,t in enumerate([0,190,375,560,740]):
        pg.evaluate("t => document.getAnimations().forEach(a => { if (a.effect && a.effect.target && a.effect.target.classList.contains('rgt-fly')) a.currentTime = t })", t)
        pg.screenshot(path=f"/tmp/fly{i}.png")
    print("fly left:", pg.evaluate("() => document.querySelectorAll('.rgt-fly').length"), "toast:", pg.inner_text("#rgt-toast"), "errors:", errs)
    b.close()
