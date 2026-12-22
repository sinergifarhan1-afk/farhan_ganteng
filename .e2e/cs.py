from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("http://localhost:3000/#/keranjang", wait_until="networkidle"); pg.wait_for_timeout(600)
    print(pg.evaluate("""() => { const g=s=>{const e=document.querySelector(s); if(!e) return s+': none'; const c=getComputedStyle(e); return s+': bg='+c.backgroundColor+' color='+c.color+' ckor='+c.getPropertyValue('--ck-or')+' acc='+c.getPropertyValue('--rgt-accent-text');}; return [g('.rgt-ck-go'), g('.rgt-ck-back'), g('.rgt-ck')].join('\\n') }"""))
    b.close()
