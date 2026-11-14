import asyncio
import os
from playwright.async_api import async_playwright

SCREENSHOT_DIR = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots"

PAGES = [
    {"name": "01_home_desktop", "url": "http://localhost:5173/", "width": 1440, "height": 900},
    {"name": "02_catalogue_desktop", "url": "http://localhost:5173/catalogue", "width": 1440, "height": 900},
    {"name": "03_login_desktop", "url": "http://localhost:5173/login", "width": 1440, "height": 900},
    {"name": "04_register_desktop", "url": "http://localhost:5173/register", "width": 1440, "height": 900},
    {"name": "05_manage_books_desktop", "url": "http://localhost:5173/librarian/books", "width": 1440, "height": 900, "login": True, "email": "librarian@booknest.edu", "pass": "LibrarianPass2026!"},
    {"name": "06_member_dashboard_desktop", "url": "http://localhost:5173/member/dashboard", "width": 1440, "height": 900, "login": True, "email": "member@booknest.edu", "pass": "MemberPass2026!"},
    {"name": "07_home_mobile", "url": "http://localhost:5173/", "width": 390, "height": 844},
    {"name": "08_catalogue_mobile", "url": "http://localhost:5173/catalogue", "width": 390, "height": 844},
    {"name": "09_login_mobile", "url": "http://localhost:5173/login", "width": 390, "height": 844},
]

async def capture():
    os.makedirs(SCREENSHOT_DIR, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        
        # Test each page
        for item in PAGES:
            context = await browser.new_context(
                viewport={"width": item["width"], "height": item["height"]},
                device_scale_factor=2
            )
            page = await context.new_page()

            # If login required
            if item.get("login"):
                email = item.get("email", "librarian@booknest.edu")
                password = item.get("pass", "LibrarianPass2026!")
                await page.goto("http://localhost:5173/login")
                await page.wait_for_selector("input[type='email']")
                await page.fill("input[type='email']", email)
                await page.fill("input[type='password']", password)
                await page.click("button[type='submit']")
                await page.wait_for_timeout(1000)

            await page.goto(item["url"])
            await page.wait_for_timeout(1000) # Wait for network/animations
            
            output_path = os.path.join(SCREENSHOT_DIR, f"{item['name']}.png")
            await page.screenshot(path=output_path, full_page=False)
            print(f"Captured: {item['name']} ({item['width']}x{item['height']}) -> {output_path}")

            # If mobile home, also test clicking the hamburger menu to capture the open drawer
            if item["name"] == "07_home_mobile":
                trigger = page.locator("#mobile-menu-trigger")
                if await trigger.count() > 0:
                    await trigger.click()
                    await page.wait_for_timeout(300)
                    menu_path = os.path.join(SCREENSHOT_DIR, "10_mobile_menu_open.png")
                    await page.screenshot(path=menu_path)
                    print(f"Captured: mobile menu open -> {menu_path}")

            await context.close()

        await browser.close()
    print("\nAll screenshots captured successfully!")

if __name__ == "__main__":
    asyncio.run(capture())
