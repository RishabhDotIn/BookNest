import asyncio
from playwright.async_api import async_playwright

async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={"width": 1440, "height": 900})
        page = await context.new_page()

        # 1. Home
        await page.goto("http://localhost:5173/", wait_until="networkidle")
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_01_home.png")

        # 2. Catalogue
        await page.goto("http://localhost:5173/catalogue", wait_until="networkidle")
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_02_catalogue.png")

        # 3. Login
        await page.goto("http://localhost:5173/login", wait_until="networkidle")
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_03_login.png")

        # 4. Register
        await page.goto("http://localhost:5173/register", wait_until="networkidle")
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_04_register.png")

        # 5. Log in as Member (Sarah)
        await page.goto("http://localhost:5173/login", wait_until="networkidle")
        member_btn = page.locator("button:has-text('Member')")
        if await member_btn.count() > 0:
            await member_btn.first.click()
            await page.wait_for_timeout(500)
            await page.click("button[type='submit']")
            await page.wait_for_timeout(1000)
        
        # Go to catalogue to inspect Member View (Image 1 View 1)
        await page.goto("http://localhost:5173/catalogue", wait_until="networkidle")
        await page.wait_for_timeout(800)
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_05_member_view.png")

        # 6. Book Details (Image 1 View 4)
        card = page.locator("article").first
        if await card.count() > 0:
            await card.click()
            await page.wait_for_timeout(1000)
            await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_06_book_details.png")

        # 7. Log out and Log in as Librarian
        await page.goto("http://localhost:5173/login", wait_until="networkidle")
        librarian_btn = page.locator("button:has-text('Librarian')")
        if await librarian_btn.count() > 0:
            await librarian_btn.first.click()
            await page.wait_for_timeout(500)
            await page.click("button[type='submit']")
            await page.wait_for_timeout(1000)
            await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_07_librarian_dashboard.png")

        # 8. Manage Books (Librarian)
        await page.goto("http://localhost:5173/librarian/books", wait_until="networkidle")
        await page.wait_for_timeout(1000)
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_08_manage_books.png")

        # 9. Add Book
        await page.goto("http://localhost:5173/librarian/books/new", wait_until="networkidle")
        await page.wait_for_timeout(1000)
        await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_09_add_book.png")

        # 10. Log in as Admin
        await page.goto("http://localhost:5173/login", wait_until="networkidle")
        admin_btn = page.locator("button:has-text('Admin')")
        if await admin_btn.count() > 0:
            await admin_btn.first.click()
            await page.wait_for_timeout(500)
            await page.click("button[type='submit']")
            await page.wait_for_timeout(1000)
            await page.screenshot(path=r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots\audit_10_admin_dashboard.png")

        await browser.close()
        print("Audit screenshots captured successfully!")

if __name__ == "__main__":
    asyncio.run(run())
