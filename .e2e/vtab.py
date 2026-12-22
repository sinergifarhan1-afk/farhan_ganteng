from playwright.sync_api import sync_playwright
B="http://localhost:3000"
with sync_playwright() as p:
    b=p.chromium.launch(); a=b.new_page(viewport={"width":1280,"height":900})
    a.goto(B+"/admin/login"); a.fill("#email","admin@example.com"); a.fill("#password","rahasia123"); a.press("#password","Enter")
    a.wait_for_url(lambda u: "login" not in u); a.goto(B+"/admin/pengaturan", wait_until="networkidle")
    a.click("button:has-text('Voucher') >> nth=0"); a.wait_for_timeout(400)
    a.screenshot(path="/tmp/v-toko.png", full_page=True)
    a.click("[role=tab]:has-text('Voucher (')"); a.wait_for_timeout(400)
    a.screenshot(path="/tmp/v-auto.png", full_page=True)
    print(a.eval_on_selector_all("[role=tab]", "e=>e.map(x=>x.innerText)"))
    b.close()
