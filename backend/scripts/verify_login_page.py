import asyncio
import os
import sys
from playwright.async_api import async_playwright

OUTPUT_DIR = r"C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\verification_screenshots"

async def run_verification():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        
        # 1. Desktop Login Page
        context_desktop = await browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        page_desktop = await context_desktop.new_page()
        print("Loading http://localhost:5173/login on Desktop (1440x900)...")
        await page_desktop.goto("http://localhost:5173/login", wait_until="networkidle")
        await page_desktop.wait_for_timeout(1000)
        
        desktop_img = os.path.join(OUTPUT_DIR, "login_desktop_verified.png")
        await page_desktop.screenshot(path=desktop_img, full_page=False)
        print(f"Captured desktop login -> {desktop_img}")

        # 2. Test Invalid Login Attempt
        print("Testing invalid login credentials...")
        await page_desktop.fill("#login-email", "invalid_test@booknest.edu")
        await page_desktop.fill("#login-password", "WrongPassword123!")
        await page_desktop.click("button[type='submit']")
        await page_desktop.wait_for_timeout(1000)
        
        error_img = os.path.join(OUTPUT_DIR, "login_invalid_error.png")
        await page_desktop.screenshot(path=error_img, full_page=False)
        print(f"Captured invalid login error -> {error_img}")

        # 3. Test Demo Account Shortcut Fill (Librarian)
        print("Testing Librarian demo account shortcut button...")
        demo_librarian_btn = page_desktop.locator("button:has-text('Eleanor Vance')")
        await demo_librarian_btn.click()
        await page_desktop.wait_for_timeout(500)
        
        email_val = await page_desktop.input_value("#login-email")
        pass_val = await page_desktop.input_value("#login-password")
        print(f"Demo fill populated: email={email_val}, pass={'*' * len(pass_val)}")
        assert email_val == "librarian@booknest.edu", f"Expected librarian@booknest.edu, got {email_val}"

        # 4. Test Successful Login Submission
        print("Submitting login form for Eleanor Vance...")
        await page_desktop.click("button[type='submit']")
        await page_desktop.wait_for_timeout(1500)
        
        current_url = page_desktop.url
        print(f"Current URL after login: {current_url}")
        assert "/librarian/dashboard" in current_url, f"Expected redirect to /librarian/dashboard, got {current_url}"

        success_img = os.path.join(OUTPUT_DIR, "login_success_dashboard.png")
        await page_desktop.screenshot(path=success_img, full_page=False)
        print(f"Captured post-login dashboard -> {success_img}")
        await context_desktop.close()

        # 5. Mobile Login Page
        context_mobile = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page_mobile = await context_mobile.new_page()
        print("Loading http://localhost:5173/login on Mobile (390x844)...")
        await page_mobile.goto("http://localhost:5173/login", wait_until="networkidle")
        await page_mobile.wait_for_timeout(1000)
        
        mobile_img = os.path.join(OUTPUT_DIR, "login_mobile_verified.png")
        await page_mobile.screenshot(path=mobile_img, full_page=False)
        print(f"Captured mobile login -> {mobile_img}")
        await context_mobile.close()

        await browser.close()
        print("\nAll login verifications passed with 100% success!")

if __name__ == "__main__":
    asyncio.run(run_verification())

