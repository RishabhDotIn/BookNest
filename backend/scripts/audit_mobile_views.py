import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        # Mobile viewport 375x812 (iPhone X/13/14 standard)
        context = await browser.new_context(viewport={"width": 375, "height": 812})
        page = await context.new_page()

        # 1. Home Mobile
        await page.goto("http://localhost:5173/", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\mobile_01_home.png")

        # 2. Catalogue Mobile
        await page.goto("http://localhost:5173/catalogue", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\mobile_02_catalogue.png")

        # 3. Mobile Menu Open
        hamburger = page.locator("#mobile-menu-trigger")
        if await hamburger.count() > 0:
            await hamburger.click()
            await page.wait_for_timeout(500)
            await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\mobile_03_menu_open.png")

        # 4. Login Mobile
        await page.goto("http://localhost:5173/login", wait_until="networkidle")
        await page.wait_for_timeout(500)
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\mobile_04_login.png")

        await browser.close()
        print("Mobile screenshots captured!")

if __name__ == "__main__":
    asyncio.run(run())

