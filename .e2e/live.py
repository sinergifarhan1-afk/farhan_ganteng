from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/#/live", wait_until="load"); pg.wait_for_timeout(2500)
    pg.screenshot(path="/tmp/live1.png")
    pg.evaluate("() => document.querySelector('.rgt-lbag').click()"); pg.wait_for_timeout(700)
    pg.screenshot(path="/tmp/live2.png")
    pg.evaluate("() => document.querySelector('[data-lsheetclose]').click()"); pg.wait_for_timeout(400)
    for i in range(3): pg.evaluate("() => document.querySelector('[data-llike]').click()"); pg.wait_for_timeout(90)
    pg.screenshot(path="/tmp/live3.png")
    print(pg.evaluate("() => [document.querySelector('[data-llike]').className, document.querySelectorAll('.rgt-heart').length]"))
    print(errs); b.close()
