from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); a=b.new_page(viewport={"width":1100,"height":900})
    a.goto("http://localhost:3000/admin/login"); a.fill("#email","admin@example.com"); a.fill("#password","rahasia123"); a.press("#password","Enter"); a.wait_for_timeout(2500)
    a.goto("http://localhost:3000/admin/sesi-live"); a.wait_for_timeout(1500)
    sec=a.locator("section", has=a.locator("h2", has_text="Flash Sale Live"))
    sec.get_by_label("Harga flash sale (Rp)").fill("60000")
    sec.get_by_role("button", name="1 jam").click()
    sec.get_by_role("button", name="Perbarui").click(); a.wait_for_timeout(2500)
    print(sec.inner_text()[-260:])
    sec.screenshot(path="/tmp/admsec.png")
    b.close()
