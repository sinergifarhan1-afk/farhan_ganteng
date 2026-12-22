from playwright.sync_api import sync_playwright
S="reglow-rice-pdrn-essence-pad-2-sisi-isi-10-pad-toner-pad-kapas-essence-hidrasi-p"
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto("http://localhost:3000/#/p/"+S, wait_until="networkidle"); pg.wait_for_timeout(600)
    pg.evaluate("() => document.querySelector('.rgt-rvs-head').click()"); pg.wait_for_timeout(1500)
    print("hash", pg.evaluate("() => location.hash")[-20:], "has page", bool(pg.query_selector(".rgt-rvp")))
    print("errors", errs[:5])
    b.close()
