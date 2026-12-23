"""Real browser smoke for the strategic territory overlay; no inference."""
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
                page.wait_for_function("!document.querySelector('#layer').disabled && !document.querySelector('#layer option[value=real-gdp]').disabled && !document.querySelector('#layer option[value=electricity]').disabled")
                page.wait_for_function("!document.querySelector('#cameraStatus').textContent.includes('Checking')")
                page.select_option("#cameraMode", "flat")
                spain = page.locator("#territoryPicker option").filter(has_text="Spain · ESP")
                page.select_option("#territoryPicker", spain.get_attribute("value"))
                page.locator("#reset").click()
                canvas = page.locator("#canvas")
                def digest():
                    return hashlib.sha256(canvas.screenshot()).hexdigest()
                original = digest()
                page.check("#strategyTokens")
                assert digest() != original
                assert "Population · 2025 · persons" in page.locator("#strategyStatus").inner_text()
                people = digest()
                page.select_option("#strategyMetric", "energy")
                assert digest() != people
                assert "Electricity generation · 2025 · TWh" in page.locator("#strategyStatus").inner_text()
                # Exact source geometry anchor; this is a graphical label, not a facility.
                page.evaluate("""async () => {
                    const {normalizeLegacyBoundaries}=await import('/atlas/globe-geo.mjs');
                    const {territoryAnchor}=await import('/atlas/strategy-map.mjs');
                    const features=normalizeLegacyBoundaries(await (await fetch('/data/ne110.countries.json')).json());
                    const [lon,lat]=territoryAnchor(features.find(f=>f.properties.iso3==='ESP'));
                    const c=document.querySelector('#canvas'), unit=Math.min(c.width/360,c.height/180);
                    window.__testAnchor=[c.width/2+lon*unit,c.height/2-lat*unit];
                }""")
                x,y = page.evaluate("window.__testAnchor")
                canvas.click(position={"x": x, "y": y})
                page.locator("[data-dossier-tab=evidence]").click()
                detail = page.locator("#detail").inner_text()
                assert '"value": 288.315' in detail and '"unit": "TWh"' in detail
                assert "not a local facility or settlement" in detail
                page.locator("#worldYear").evaluate("(e)=>{e.value='1960';e.dispatchEvent(new Event('input'))}")
                assert "1960" in page.locator("#strategyStatus").inner_text()
                canvas.click(position={"x": x, "y": y})
                assert '"value": null' in page.locator("#detail").inner_text()
                page.uncheck("#strategyTokens")
                assert "Flat map only" in page.locator("#strategyStatus").inner_text()
                assert not errors, errors
                print("PASS strategy overlay, changed frames, exact click evidence, historical null and reversible toggle")
            finally:
                browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    run(parser.parse_args().chromium)
