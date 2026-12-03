import asyncio, sys, json
from playwright.async_api import async_playwright
STAGE=open('stage.js').read()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1600,'height':900})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8767/index.html'); await pg.wait_for_timeout(2500)
        await pg.evaluate('__ph.startMatch()'); await pg.wait_for_function('__ph.G.countdown<=0',timeout=60000); await pg.wait_for_timeout(500)
        await pg.add_style_tag(content="body>*:not(#c){display:none!important} #c{display:block!important}")
        shots=json.loads(sys.argv[1])
        for i,s in enumerate(shots):
            await pg.evaluate("(()=>{"+STAGE+f";stage({json.dumps(s)})"+"})()")
            for k,ms in enumerate(s.get('snap',[400])):
                print('before',await pg.evaluate("__ph.G.projs.length")); await pg.wait_for_timeout(ms); print('after',await pg.evaluate("__ph.G.projs.map(p=>p.drink+(p.rocket?'R':'')+' '+[p.x,p.y,p.z].map(v=>v.toFixed(1)).join(','))"), await pg.evaluate("__ph.G.fighters.slice(0,4).map(f=>[f.pos.x,f.pos.z].map(v=>v.toFixed(1)).join(','))")); await pg.locator('#c').screenshot(path=f"np_{s['name']}_{k}.png")
        print(errs[:3]); await b.close()
asyncio.run(main())
