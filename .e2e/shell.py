from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":844})
    pg.goto("http://localhost:3000/", wait_until="networkidle"); pg.wait_for_timeout(500)
    a=pg.evaluate("() => document.querySelector('#rgt-app').innerHTML.split('<div class=\"rgt-body\">')[0]")
    pg.evaluate("() => location.hash='#/produk'"); pg.wait_for_timeout(500)
    c=pg.evaluate("() => document.querySelector('#rgt-app').innerHTML.split('<div class=\"rgt-body\">')[0]")
    import difflib
    for l in difflib.unified_diff(a.replace('><','>\n<').split('\n'), c.replace('><','>\n<').split('\n'), lineterm='',n=0): print(l[:300])
    b.close()
