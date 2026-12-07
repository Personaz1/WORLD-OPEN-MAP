"""Browser acceptance for resource economics and fuel generation (no live inference)."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright


def run(chrome):
    root = Path(__file__).resolve().parents[1]
    server = subprocess.Popen([sys.executable, str(root / "scripts/serve_atlas.py"), "--port", "0"],
                              cwd=root, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        url = server.stdout.readline().strip().removeprefix("Private atlas: ")
        assert url.startswith("http://127.0.0.1:")
        with sync_playwright() as p:
            options = {"headless": True, "args": ["--enable-webgl", "--enable-unsafe-swiftshader"]}
            if chrome:
                options["executable_path"] = chrome
            browser = p.chromium.launch(**options)
            try:
                page = browser.new_page(viewport={"width": 1500, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(url, wait_until="load")
                page.wait_for_function("!document.querySelector('#layer option[value=rent-total]').disabled && !document.querySelector('#layer option[value=fuel-6]').disabled && !document.querySelector('#cameraStatus').textContent.includes('Checking')")
                page.select_option("#cameraMode", "flat")
                page.locator('[data-world-mode=resources]').click()
                assert page.locator("#layer").input_value() == "rent-total"
                assert "last numeric year 2021" in page.locator("#legend").inner_text()
                page.locator("#mineralExplorer > summary").click()
                page.wait_for_function("document.querySelector('#mineralStatus').textContent.includes('3,303 records')")
                assert page.locator("#mineralChapter option").count() == 83
                assert page.locator("#mineralChapter").input_value() == "LITHIUM"
                assert page.locator("#mineralYear").input_value() == "2025"
                assert "Australia · 92,000 metric tons (estimated)" in page.locator("#mineralRows").inner_text()
                assert "United States · W" in page.locator("#mineralRows").inner_text()
                assert "World total · 290,000 metric tons (estimated)" in page.locator("#mineralRows").inner_text()
                page.locator("#mineralRows summary").filter(has_text="World total").click()
                assert "Excludes U.S. production" in page.locator("#mineralRows").inner_text()
                page.fill("#mineralCountry", "Chile")
                assert "Chile · 56,000 metric tons" in page.locator("#mineralRows").inner_text()
                assert "Australia · 92,000" not in page.locator("#mineralRows").inner_text()
                page.fill("#mineralCountry", "")
                page.select_option("#mineralYear", "2024")
                assert "Australia · 82,700 metric tons" in page.locator("#mineralRows").inner_text()
                page.select_option("#mineralSeries", label="Lithium · Reserves · metric tons")
                assert page.locator("#mineralYear").input_value() == "2025"
                assert "37,000,000 metric tons" in page.locator("#mineralRows").inner_text()
                page.select_option("#mineralSeries", label="Lithium · Mine production · metric tons")
                page.select_option("#mineralYear", "2025")
                page.locator("#mineralShowMap").click()
                assert page.locator("#layer").input_value() == "minerals"
                assert page.locator("#worldYear").input_value() == "2025"
                assert "Lithium" in page.locator("#legend").inner_text()
                assert "purple = withheld" in page.locator("#legend").inner_text()
                page.select_option("#territoryPicker", label="Australia · AUS")
                assert "92,000 metric tons" in page.locator("#mineralTerritory").inner_text()
                page.select_option("#territoryPicker", label="United States of America · USA")
                assert "United States · W" in page.locator("#mineralTerritory").inner_text()
                page.locator("#worldYear").evaluate("(e)=>{e.value='1960';e.dispatchEvent(new Event('input'))}")
                assert page.locator("#mineralYear").input_value() == "1960"
                assert "not zero" in page.locator("#mineralTerritory").inner_text()
                page.select_option("#mineralYear","2025")
                assert page.locator("#worldYear").input_value() == "2025"
                if not page.locator('#cameraMode option[value=globe]').is_disabled():
                    page.select_option("#cameraMode", "globe")
                    page.wait_for_function("!document.querySelector('#globeCanvas').hidden")
                    page.wait_for_timeout(250)
                    page.select_option("#mineralSeries",label="Lithium · Reserves · metric tons")
                    assert "Reserves" in page.locator("#legend").inner_text()
                    page.select_option("#cameraMode", "flat")
                page.select_option("#layer","rent-total")
                page.locator("#mineralExplorer > summary").click()
                print("PASS USGS mineral explorer: exact source series, estimates, qualifiers, year and filter")
                page.locator("#worldYear").evaluate("(e)=>{e.value='2021';e.dispatchEvent(new Event('input'))}")
                assert page.locator("#resourceRanking button").count() == 12
                # Select a territory via its verified map identity and preserve selection.
                page.select_option("#territoryPicker", label="Spain · ESP")
                assert "0.1152 % of GDP" in page.locator("#resourceValues").inner_text()
                assert "0.0965 % of GDP" in page.locator("#resourceValues").inner_text()
                assert "0 % of GDP" in page.locator("#resourceValues").inner_text()
                flat = page.locator("#canvas")
                rent = hashlib.sha256(flat.screenshot()).hexdigest()
                page.select_option("#layer", "fuel-6")
                assert "Solar generation" in page.locator("#legend").inner_text()
                assert "TWh" in page.locator("#fuelValues").inner_text()
                assert hashlib.sha256(flat.screenshot()).hexdigest() != rent
                page.locator("#worldYear").evaluate("(e)=>{e.value='2025';e.dispatchEvent(new Event('input'))}")
                assert "2025" in page.locator("#legend").inner_text()
                assert page.locator("#resourceValues").inner_text().count("Unavailable") == 6
                page.select_option("#layer", "rent-total")
                assert page.locator("#resourceRanking button").count() == 0
                assert "0/" in page.locator("#legend").inner_text()
                page.locator("#worldYear").evaluate("(e)=>{e.value='2021';e.dispatchEvent(new Event('input'))}")
                assert page.locator("#resourceRanking button").count() == 12
                page.locator("#resourceRanking button").first.click()
                assert "Conditional publisher-code" in page.locator("#detail").text_content()
                # 3D rendering uses the same admitted country rows.
                if not page.locator('#cameraMode option[value=globe]').is_disabled():
                    page.select_option("#cameraMode", "globe")
                    page.wait_for_function("!document.querySelector('#globeCanvas').hidden")
                    page.wait_for_timeout(250)
                    globe = page.locator("#globeCanvas")
                    r = hashlib.sha256(globe.screenshot()).hexdigest()
                    page.select_option("#layer", "fuel-6")
                    page.wait_for_timeout(250)
                    assert hashlib.sha256(globe.screenshot()).hexdigest() != r
                    print("PASS 3D resource/fuel map")
                else:
                    print("SKIP 3D: WebGL unavailable")
                assert not errors, errors
                print("PASS flat resource map, real WDI values, historical nulls, rankings, fuel layers")
            finally:
                browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    run(parser.parse_args().chromium)
