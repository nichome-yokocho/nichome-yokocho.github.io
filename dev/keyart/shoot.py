import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1000,'height':600})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8766/index.html'); await pg.wait_for_timeout(500)
        for id in sys.argv[1:]:
            await pg.evaluate(f"render('{id}')"); await pg.wait_for_timeout(200)
            data=await pg.evaluate("document.getElementById('out').toDataURL('image/png')")
            import base64; open(f'out_{id}.png','wb').write(base64.b64decode(data.split(',')[1]))
        print(errs); await b.close()
asyncio.run(main())
