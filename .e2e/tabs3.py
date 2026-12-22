from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/", wait_until="networkidle"); pg.wait_for_timeout(600)
    def go(h, w=450): pg.evaluate(f"() => location.hash='{h}'"); pg.wait_for_timeout(w)
    pg.evaluate("() => window.__t = document.querySelector('.rgt-store > .rgt-body')"); go('#/produk')
    pg.evaluate("() => window.__p = document.querySelector('.rgt-store > .rgt-body')"); go('#/')
    print("toko reused:", pg.evaluate("() => document.querySelector('.rgt-store > .rgt-body') === window.__t")); go('#/produk')
    print("produk reused:", pg.evaluate("() => document.querySelector('.rgt-store > .rgt-body') === window.__p"))
    # sort on produk (rerender same tab)
    pg.evaluate("() => document.querySelector('[data-sort=terlaris]').click()"); pg.wait_for_timeout(300)
    print("sort on:", pg.evaluate("() => document.querySelector('[data-sort=terlaris]').classList.contains('on')"), "bodies", pg.evaluate("() => document.querySelectorAll('.rgt-store .rgt-body').length"))
    go('#/kategori'); first = pg.evaluate("() => document.querySelector('.rgt-store .rgt-body a[href^=\"#/kategori/\"]')?.getAttribute('href')")
    go(first); print("kategori detail:", first, pg.evaluate("() => document.querySelector('.rgt-crumb b')?.textContent"), pg.evaluate("() => document.querySelector('.rgt-tabs a.on').textContent"))
    go('#/kategori'); print("back to kategori list:", pg.evaluate("() => !!document.querySelector('.rgt-crumb')"))
    # product detail then back
    go('#/produk'); href = pg.evaluate("() => document.querySelector('.rgt-card').getAttribute('href')"); go(href)
    print("detail page store?", pg.evaluate("() => !!document.querySelector('.rgt-store')"))
    pg.go_back(); pg.wait_for_timeout(500); print("back ->", pg.evaluate("() => location.hash"), pg.evaluate("() => document.querySelector('.rgt-tabs a.on').textContent"))
    # rapid taps
    for h in ['#/kategori', '#/', '#/produk', '#/kategori']: go(h, 40)
    pg.wait_for_timeout(500)
    print("rapid: bodies", pg.evaluate("() => document.querySelectorAll('.rgt-store .rgt-body').length"), pg.evaluate("() => document.querySelector('.rgt-tabs').dataset.tab"), "style", pg.evaluate("() => document.querySelector('.rgt-store > .rgt-body').getAttribute('style')"))
    # click tab links for real
    pg.evaluate("() => scrollTo(0,0)"); pg.click(".rgt-tabs a[href='#/']"); pg.wait_for_timeout(60); pg.screenshot(path="/tmp/mid1.png")
    pg.wait_for_timeout(400); pg.screenshot(path="/tmp/end1.png")
    print("errors:", errs); ctx.close(); b.close()
