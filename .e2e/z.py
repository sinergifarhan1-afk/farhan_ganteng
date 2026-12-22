from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("http://localhost:3000/", wait_until="networkidle"); pg.wait_for_timeout(800)
    pg.evaluate("() => { const s = JSON.parse(document.getElementById('rgt-data').textContent).products.find(p=>p.price>0).slug; location.hash='#/p/'+s }"); pg.wait_for_timeout(600)
    pg.click("[data-pd-sheet='cart']"); pg.wait_for_timeout(400); pg.wait_for_timeout(300)
    print(pg.evaluate("""() => { const t=document.getElementById('rgt-toast'); const r=t.getBoundingClientRect(); const lp=document.querySelector('.rgt-livepop'); const lr=lp.getBoundingClientRect(); const x=Math.max(r.left,lr.left)+5, y=Math.max(r.top,lr.top)+20; const el=document.elementFromPoint(x,y); return {toastZ:getComputedStyle(t).zIndex, liveZ:getComputedStyle(lp).zIndex, hit: el.className || el.tagName, inLive: !!el.closest('.rgt-livepop'), x, y, r:[r.left,r.top,r.right,r.bottom], lr:[lr.left,lr.top,lr.right,lr.bottom]} }"""))
    pg.screenshot(path="/tmp/z.png", clip={"x":0,"y":280,"width":390,"height":200})
    b.close()
