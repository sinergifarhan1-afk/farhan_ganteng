import re
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); a=b.new_context(viewport={"width":1100,"height":900}).new_page(); errs=[]
    a.on("pageerror", lambda e: errs.append(str(e))); a.on("dialog", lambda d: d.accept())
    a.goto("http://localhost:3000/admin/login"); a.fill("#email","admin@example.com"); a.fill("#password","rahasia123"); a.press("#password","Enter"); a.wait_for_timeout(2500)
    a.goto("http://localhost:3000/admin/order"); a.wait_for_timeout(1200); a.click("text=RGI-261218-TEST01"); a.wait_for_timeout(1500)
    a.click("text=Buat & kirim akses"); a.wait_for_timeout(2500)
    href=unquote(a.get_attribute("text=Kirim lewat WhatsApp (manual)", "href"))
    link=re.search(r"(http\S+/akun/atur\?t=\S+)", href).group(1).replace("https://reglowindonesia.com","http://localhost:3000")
    link=re.sub(r"^https?://[^/]+", "http://localhost:3000", link); print("link ok", "/akun/atur?t=" in link)
    m=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2).new_page(); m.on("pageerror", lambda e: errs.append(str(e)))
    m.goto(link); m.wait_for_timeout(800); m.screenshot(path="/tmp/at1.png")
    m.fill("#ak-new1","rahasiaku1"); m.fill("#ak-new2","rahasiaku1"); m.click("button:has-text('Simpan')"); m.wait_for_timeout(2500)
    print("after:", m.url, m.locator("h1").inner_text())
    m.goto(link); m.wait_for_timeout(800); print("reuse:", m.locator("h2").first.inner_text())
    m.goto("http://localhost:3000/akun/atur?t=xxx"); m.wait_for_timeout(500); print("bad:", m.locator("h2").first.inner_text())
    print(errs); b.close()
