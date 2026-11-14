import sys
import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        print("Navigating to http://localhost:5173/catalogue...")
        await page.goto("http://localhost:5173/catalogue", wait_until="networkidle")
        await page.wait_for_timeout(1000)

        # Take full screenshot
        screenshot_path = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\current_catalogue_1440.png"
        await page.screenshot(path=screenshot_path)
        print(f"Catalogue screenshot saved to: {screenshot_path}")

        # Check for any elements before Discover Knowledge
        h1 = await page.query_selector("h1")
        if h1:
            text = await h1.inner_text()
            print(f"H1 innerText: {repr(text)}")
            outer_html = await h1.evaluate("el => el.outerHTML")
            print(f"H1 outerHTML: {outer_html}")

        # Navigate to home
        print("Navigating to http://localhost:5173/...")
        await page.goto("http://localhost:5173/", wait_until="networkidle")
        await page.wait_for_timeout(1000)
        home_path = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\current_home_1440.png"
        await page.screenshot(path=home_path)
        print(f"Home screenshot saved to: {home_path}")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())

