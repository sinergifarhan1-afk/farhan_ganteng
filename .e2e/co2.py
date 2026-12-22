import json
from playwright.sync_api import sync_playwright
RATES={"success":True,"weight_grams":300,"data":[
 {"key":"jnt_ez","courier":"jnt","courier_name":"JNT","service":"EZ","service_name":"EZ","cost":16000,"etd":"1-2","group":"reguler","group_label":"Reguler"},
 {"key":"jne_jtr","courier":"jne","courier_name":"JNE","service":"JTR","service_name":"JTR","cost":12000,"etd":"3-5","group":"hemat","group_label":"Hemat"},
 {"key":"jne_yes","courier":"jne","courier_name":"JNE","service":"YES","service_name":"YES","cost":44000,"etd":"1","group":"nextday","group_label":"Next Day"}]}
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2)
    def route(r):
        u=r.request.url
        if any(h in u for h in ["facebook","tiktok","fonts.g","midtrans"]): return r.abort()
        if "/api/checkout/districts" in u: return r.fulfill(status=200, content_type="application/json", body=json.dumps({"success":True,"data":[{"code":"999","label":"Gubeng, Surabaya, Jawa Timur"}]}))
        if "/api/checkout/rates" in u: return r.fulfill(status=200, content_type="application/json", body=json.dumps(RATES))
        return r.continue_()
    ctx.route("**/*", route)
    pg=ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://localhost:3000/checkout", wait_until="networkidle")
    pid=pg.evaluate("() => window.RGCS_CONFIG.products.find(p=>p.price>=60000).id")
    pg.goto("http://localhost:3000/checkout?rg_items="+pid+"%3A2", wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.click("[data-rgcs-open=\"addr\"]"); pg.wait_for_timeout(300)
    pg.fill("[data-rgcs-field=\"name\"]","Sari Uji"); pg.fill("[data-rgcs-field=\"phone\"]","081234567890")
    pg.fill("[data-rgcs-field=\"district_search\"]","gubeng"); pg.wait_for_timeout(1200)
    pg.click("[data-rgcs-suggest] li >> nth=0"); pg.fill("[data-rgcs-field=\"address\"]","Jl. Mawar No. 1 RT 01 RW 02")
    pg.click("[data-rgcs-save-addr]"); pg.wait_for_timeout(1500)
    pg.screenshot(path="/tmp/co2.png", full_page=True)
    print("errors", errs)
    b.close()
