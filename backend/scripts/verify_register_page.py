import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        # 1. Register Desktop
        await page.goto("http://localhost:5173/register", wait_until="networkidle")
        await page.wait_for_timeout(800)
        reg_path = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\register_desktop_verified.png"
        await page.screenshot(path=reg_path)
        print(f"Register screenshot saved: {reg_path}")

        # 2. Register Mobile
        mobile_context = await browser.new_context(viewport={"width": 375, "height": 812})
        m_page = await mobile_context.new_page()
        await m_page.goto("http://localhost:5173/register", wait_until="networkidle")
        await m_page.wait_for_timeout(800)
        reg_mobile_path = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\register_mobile_verified.png"
        await m_page.screenshot(path=reg_mobile_path)
        print(f"Register mobile screenshot saved: {reg_mobile_path}")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(run())

