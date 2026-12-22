from playwright.sync_api import sync_playwright
from PIL import Image
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844})
    ctx.route("**/*", lambda r: r.abort() if any(h in r.request.url for h in ["facebook","tiktok","youtube","fonts.g"]) else r.continue_())
    pg=ctx.new_page(); pg.goto("http://localhost:3000/", wait_until="networkidle"); pg.wait_for_timeout(600)
    pg.evaluate("() => { document.querySelectorAll('.rgt-livepop').forEach(x=>x.style.display='none'); scrollTo(0,700); }"); pg.wait_for_timeout(300)
    shots=[]
    pg.evaluate("() => { location.hash='#/produk'; document.getAnimations().forEach(a=>a.pause()); }")
    for t in [0,60,120,180,240]:
        pg.evaluate(f"() => document.getAnimations().forEach(a=>{{ a.currentTime={t}; }})")
        f=f"/tmp/f{t}.png"; pg.screenshot(path=f); shots.append(f)
    ims=[Image.open(f) for f in shots]; w,h=ims[0].size
    c=Image.new('RGB',(w*5+40,h),'white')
    for i,im in enumerate(ims): c.paste(im,(i*(w+10),0))
    c.resize((c.width*2//3,c.height*2//3)).save('/tmp/frames.png')
    ctx.close(); b.close()
