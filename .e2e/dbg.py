from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page()
    pg.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook", "tiktok", "fonts.g", "midtrans"]) else r.continue_())
    pg.on("console", lambda m: print("console", m.text))
    pg.on("pageerror", lambda e: print("err", e))
    pg.goto("http://localhost:3000/checkout?rg_items=shp-401772353145%3A1&rg_voucher=DISKON10", wait_until="networkidle"); pg.wait_for_timeout(1500)
    print(pg.evaluate("() => [typeof window.rgt, typeof window.RG_TRACK, typeof window.RGTrack, !!document.querySelector('script[src*=rgtrack]')]"))
    br.close()
