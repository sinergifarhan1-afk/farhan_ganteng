from playwright.sync_api import sync_playwright
B = "http://localhost:3000"
with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": 390, "height": 844})
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook", "tiktok", "youtube", "fonts.g", "midtrans"]) else r.continue_())
    # admin
    a = br.new_context(viewport={"width": 1280, "height": 900}).new_page()
    a.goto(B + "/admin/login", wait_until="networkidle")
    a.fill("#email","admin@example.com"); a.fill("#password","rahasia123"); a.press("#password","Enter")
    a.wait_for_url(lambda u: "login" not in u)
    a.goto(B + "/admin/perilaku", wait_until="networkidle")
    print("admin title", a.inner_text("h1"))
    a.screenshot(path="/tmp/e2e-admin.png", full_page=True)
    link = a.query_selector("table a[href*='pengunjung=']")
    link.click(); a.wait_for_load_state("networkidle"); a.wait_for_timeout(800)
    a.screenshot(path="/tmp/e2e-journey.png", full_page=False)
    a.goto(B + "/admin/pengaturan-checkout", wait_until="networkidle")
    t = a.query_selector("button:has-text('Tracking')")
    if t: t.click(); a.wait_for_timeout(500)
    a.screenshot(path="/tmp/e2e-tracking.png", full_page=True)
    br.close()
