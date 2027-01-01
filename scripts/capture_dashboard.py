"""Capture both city views from a running dashboard server."""

import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

target = Path(__file__).resolve().parents[1] / "docs/figures"
target.mkdir(parents=True, exist_ok=True)
url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173/"
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"), headless=True, args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.goto(url, wait_until="domcontentloaded")
    page.locator("rect.library").first.wait_for()
    page.screenshot(path=target / "nyc-dashboard.png", full_page=True)
    page.locator(".gap").screenshot(path=target / "nyc-gap-map.png")
    page.locator("#map rect.library").nth(80).hover(force=True)
    page.screenshot(path=target / "nyc-map-detail.png")
    page.mouse.move(0, 0)
    page.locator(".panels select").select_option(label="Brooklyn")
    page.locator(".panels .panel").first.screenshot(path=target / "brooklyn.png")
    page.get_by_role("button", name="Chicago").click()
    page.screenshot(path=target / "chicago-dashboard.png", full_page=True)
    page.locator(".gap").screenshot(path=target / "chicago-gap-map.png")
    page.locator("#gap-map circle.cell").nth(150).hover(force=True)
    page.screenshot(path=target / "chicago-gap-detail.png")
    page.mouse.move(0, 0)
    page.locator(".gap select").select_option(label="Hyde Park")
    page.locator(".gap").screenshot(path=target / "hyde-park.png")
    browser.close()
