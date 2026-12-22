import json, sys
from playwright.sync_api import sync_playwright
o={"order_code":"RGI-261217-TEST01","payment_status":"pending","total":75482,"subtotal":70000,"shipping_cost":10000,"voucher_product":4518,"voucher_shipping":0,"service_fee":0,
   "created_at":"17-12-2026 23:23","payment_label":"Bank BRI","courier":"J&T EZ","first_name":"Rene","resi":"",
   "items":[{"id":"1","name":"Reglow Rice PDRN Boosting Serum 20ml","price":70000,"qty":1,"image":""}],
   "payment":{"type":"va","method":"bri_va","bank":"bri","label":"Bank BRI","number":"128089561326283 6".replace(" ",""),"biller_code":"","expires_at":"2026-12-18T16:23:00Z"},"pixels":[]}
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else (r.fulfill(status=200, content_type="application/json", body=json.dumps({"success":True, **o})) if "order-status" in r.request.url else r.continue_()))
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/terima-kasih?order=RGI-261217-TEST01", wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.screenshot(path="/tmp/pay1.png", full_page=True)
    pg.screenshot(path="/tmp/pay1v.png")
    pg.evaluate("() => document.querySelector('[data-rgct-payok]').click()"); pg.wait_for_timeout(500)
    pg.screenshot(path="/tmp/pay2.png", full_page=False)
    pg.evaluate("() => document.querySelector('[data-rgct-view=detail]').click()"); pg.wait_for_timeout(400)
    pg.screenshot(path="/tmp/pay3.png", full_page=False)
    pg.evaluate("() => document.querySelector('.rgcs-head [data-rgct-view]').click()"); pg.wait_for_timeout(300)
    print("back to:", pg.evaluate("() => !!document.querySelector('.rgct-pend')"))
    pg.reload(wait_until="networkidle"); pg.wait_for_timeout(500)
    print("after reload pend:", pg.evaluate("() => !!document.querySelector('.rgct-pend')"))
    print(errs); b.close()
