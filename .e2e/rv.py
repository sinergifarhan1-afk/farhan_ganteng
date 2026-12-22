from playwright.sync_api import sync_playwright
S="reglow-rice-pdrn-essence-pad-2-sisi-isi-10-pad-toner-pad-kapas-essence-hidrasi-p"
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/#/p/"+S, wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const l=document.querySelector('.rgt-livepop'); if (l) l.style.display='none' }")
    el=pg.query_selector("#rgt-reviews"); el.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    bb=el.bounding_box(); pg.screenshot(path="/tmp/rv1.png", clip={"x":0,"y":max(0,bb["y"]-10),"width":390,"height":min(844,bb["height"]+80)})
    pg.evaluate("() => document.querySelector('.rgt-rvs-head').click()"); pg.wait_for_timeout(1500)
    pg.evaluate("() => { const l=document.querySelector('.rgt-livepop'); if (l) l.style.display='none' }")
    pg.screenshot(path="/tmp/rv2.png")
    pg.evaluate("() => document.querySelector('[data-rv-kw]').click()"); pg.wait_for_timeout(1200); pg.screenshot(path="/tmp/rv3.png")
    pg.evaluate("() => document.querySelector('[data-rv-help]').click()"); pg.wait_for_timeout(600)
    print("help text", pg.inner_text("[data-rv-help] >> nth=0"))
    pg.evaluate("() => document.querySelectorAll('.rgt-rvp-tabs a')[1].click()"); pg.wait_for_timeout(1500); pg.screenshot(path="/tmp/rv4.png")
    print("errors", errs)
    b.close()
