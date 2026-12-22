from urllib.parse import unquote
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":1200,"height":900}); a=ctx.new_page(); errs=[]
    a.on("pageerror", lambda e: errs.append(str(e)))
    a.goto("http://localhost:3000/admin/login"); a.fill("#email","admin@example.com"); a.fill("#password","rahasia123"); a.press("#password","Enter"); a.wait_for_timeout(2500)
    a.goto("http://localhost:3000/admin/follow-up-akun"); a.wait_for_timeout(1500); a.screenshot(path="/tmp/fu1.png")
    row=a.locator("tr", has_text="RGI-261218-FU0001")
    with ctx.expect_page() as pi: row.get_by_role("button", name="Kirim WhatsApp").click()
    w=pi.value; w.wait_for_timeout(2500); print("opened:", unquote(w.url)[:200])
    a.wait_for_timeout(1500); print("still in belum?", a.locator("tr", has_text="RGI-261218-FU0001").count())
    a.goto("http://localhost:3000/admin/follow-up-akun?tab=sudah"); a.wait_for_timeout(1200); print("in sudah:", a.locator("tr", has_text="RGI-261218-FU0001").count())
    a.screenshot(path="/tmp/fu2.png"); print(errs); b.close()
