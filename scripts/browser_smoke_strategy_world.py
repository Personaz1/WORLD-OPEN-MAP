"""Browser acceptance for native H3 strategy workspace and real reference places."""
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
                page.wait_for_function("!document.querySelector('#layer').disabled && !document.querySelector('#cameraStatus').textContent.includes('Checking')")
                page.locator("#strategyWorldToggle").click()
                page.wait_for_function("document.querySelector('#strategyWorldStatus').textContent.includes('9,222 reference places')")
                assert page.locator("#cameraMode").input_value() == "flat"
                assert "H3 R1" in page.locator("#mapModeTitle").inner_text()
                assert "842 cells" in page.locator("#strategyWorldStatus").inner_text()
                page.fill("#strategySearch", "Madrid")
                page.locator("#strategySearchResults button").filter(has_text="Madrid · city · Spain").first.click()
                assert "H3 resolution 5" in page.locator("#strategyTileIdentity").inner_text()
                assert "Madrid · city" in page.locator("#strategyTileObjects").inner_text()
                assert "ne:1159151503" in page.locator("#strategyTileObjects").inner_text()
                page.locator("#strategyZoomTile").click()
                assert "H3 resolution 6" in page.locator("#strategyTileIdentity").inner_text()
                assert "Madrid · city" in page.locator("#strategyTileObjects").inner_text()
                assert page.locator("#strategyZoomTile").is_disabled()
                assert "km²" in page.locator("#strategyTileFacts").inner_text()
                page.select_option("#strategyTerrain", "elevation")
                page.wait_for_function("document.querySelector('#strategyTerrainStatus').textContent.includes('source grid 0.25°')")
                canvas = page.locator("#canvas")
                relief = hashlib.sha256(canvas.screenshot()).hexdigest()
                assert "Source context at the H3 center" in page.locator("#strategyTileTerrain").inner_text()
                assert "Source 0.25°" in page.locator("#strategyTileTerrain").inner_text()
                assert "Negative elevations" in page.locator("#strategyTerrainLegend").inner_text()
                page.select_option("#strategyTerrain", "vegetation")
                assert "archival 1983" in page.locator("#strategyTerrainStatus").inner_text()
                vegetation = hashlib.sha256(canvas.screenshot()).hexdigest()
                page.select_option("#strategyTerrain", "cultivation")
                crop = hashlib.sha256(canvas.screenshot()).hexdigest()
                assert len({relief, vegetation, crop}) == 3
                assert "75% cultivated" in page.locator("#strategyTileTerrain").inner_text()
                assert "not modern land cover" in page.locator("#strategyTerrainLegend").inner_text()
                page.locator("#worldYear").evaluate("(e)=>{e.value='1960';e.dispatchEvent(new Event('input'))}")
                assert "independent of world year" in page.locator("#strategyTerrainStatus").inner_text()
                page.select_option("#layer", "population")
                assert "Physical raster paused" in page.locator("#strategyTerrainStatus").inner_text()
                page.select_option("#strategyTerrain", "elevation")
                assert page.locator("#layer").input_value() == "boundaries"
                print("PASS three physical source rasters, H3 context, archive-year separation and thematic pause")
                page.locator("#strategyWorldToggle").click()
                assert page.locator("#strategyWorldControls").is_hidden()
                assert page.locator("#mapModeTitle").inner_text() == "EARTH / OBSERVATION MODE"
                assert not errors, errors
                print("PASS native H3 R1-R6 strategy map, real Madrid search, exact cell membership, reversible mode")
            finally:
                browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    run(parser.parse_args().chromium)
