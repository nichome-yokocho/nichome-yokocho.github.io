import asyncio, json, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg=await b.new_page(viewport={'width':1600,'height':900},device_scale_factor=1)
        await pg.add_init_script("""localStorage.setItem('sgr2_slots', JSON.stringify([{who:'human',name:'タクミ',look:'gachi'},{who:'human',name:'ルル',look:'drag'},{who:'human',name:'ユウ',look:'mae'},{who:'human',name:'ケン',look:'kuma'}])); window.__pixf=1.6; localStorage.setItem('sgr2_cfg', JSON.stringify({need:'3',speed:'1'}));""")
        await pg.goto('http://localhost:8769/index.html'); await pg.wait_for_timeout(800)
        await pg.click('#startBtn'); await pg.wait_for_timeout(1500); await pg.click('#cutskip'); await pg.wait_for_timeout(1200)
        try:
            await pg.click('#sheet .mbtns button',timeout=3000)
        except Exception: pass
        await pg.wait_for_timeout(1500)
        if sys.argv[1]=='nodes':
            print(await pg.evaluate("__N.filter(n=>n.wx>38&&n.wx<56&&n.wz>8&&n.wz<34).map(n=>[n.id,n.wx.toFixed(1),n.wz.toFixed(1),n.type,n.adj.join('/')].join(' '))"))
        else:
            shots=json.loads(sys.argv[1])
            for s in shots:
                await pg.evaluate("(s)=>{const G=__G(); window.__stop=true; G.players.forEach((q,i)=>{const id=s.nodes[i]; const n=__N[id]; q.node=id; q.ax=n.wx+(s.off?s.off[i][0]:0); q.az=n.wz+(s.off?s.off[i][1]:0);}); G.aunt=s.aunt; document.getElementById('game').classList.add('cutting'); __cam.cut=null; setTimeout(()=>{const now=performance.now(); __cam.cut={shots:[{from:s.from,to:s.from,look:s.look,look2:s.look,ms:1e9,cap:''}],i:0,t0:now,done(){},skip(){return false}};},400);}", s)
                await pg.wait_for_timeout(2200)
                await pg.locator('#cv').screenshot(path=f"sg_{s['name']}.png")
        await b.close()
asyncio.run(main())
