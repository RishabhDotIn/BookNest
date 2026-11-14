import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        await page.goto("http://localhost:5173/register", wait_until="networkidle")

        # Fill registration form
        test_email = f"ada.lovelace.{asyncio.get_event_loop().time()}@booknest.edu"
        await page.fill("#register-name", "Ada Lovelace")
        await page.fill("#register-email", test_email)
        await page.fill("#register-password", "Password123!")
        await page.fill("#register-confirm-password", "Password123!")

        # Toggle password visibility
        eye_buttons = page.locator("button[aria-label='Show password']")
        if await eye_buttons.count() > 0:
            await eye_buttons.first.click()
            await page.wait_for_timeout(200)

        # Submit form
        await page.click("button[type='submit']")
        await page.wait_for_timeout(1500)

        # Take screenshot of resulting view
        after_reg_path = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\after_register_flow.png"
        await page.screenshot(path=after_reg_path)
        print(f"After registration screenshot saved: {after_reg_path}")

        # Verify redirection to home or catalogue and toast
        current_url = page.url
        print(f"Current URL after register: {current_url}")

        await browser.close()

if __name__ == "__main__":
    asyncio.run(run())

