from playwright.sync_api import sync_playwright
B="http://localhost:3000"
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/", wait_until="networkidle")
    pg.evaluate("""() => { const D = JSON.parse(document.getElementById('rgt-data').textContent); const ps = D.products.filter(p => p.price > 0).slice(0,5);
      localStorage.setItem('rgt_cart', JSON.stringify(ps.map((p,i) => ({slug:p.slug, variant:0, vname:'', qty: i===0?2:1, on: i===0})))); }""")
    pg.goto(B+"/#/keranjang", wait_until="networkidle"); pg.reload(wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.screenshot(path="/tmp/cart1.png")
    pg.evaluate("() => document.querySelector('[data-toggle=\"0\"]').click()")
    pg.wait_for_timeout(300); pg.screenshot(path="/tmp/cart2.png")
    pg.evaluate("() => document.querySelector('[data-toggle=\"0\"]').click()"); pg.wait_for_timeout(200)
    pg.click("[data-cart-sum]"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/cart3.png")
    pg.click("[data-cart-sum]"); pg.click(".rgt-ck-vrow"); pg.wait_for_timeout(500); pg.screenshot(path="/tmp/cart4.png")
    pg.click(".rgt-ck-sheetfoot button"); pg.click(".rgt-ck-edit"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/cart5.png")
    print("errors", errs)
    b.close()
