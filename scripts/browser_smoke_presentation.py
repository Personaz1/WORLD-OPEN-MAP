"""Acceptance test for the seven-chapter presentation on real local archives."""
import argparse
from pathlib import Path
import subprocess
import sys
from playwright.sync_api import sync_playwright

def run(chrome):
    root=Path(__file__).resolve().parents[1]
    server=subprocess.Popen([sys.executable,str(root/"scripts/serve_atlas.py"),"--port","0"],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
    try:
        url=server.stdout.readline().strip().removeprefix("Private atlas: ")
        assert url.startswith("http://127.0.0.1:")
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True,executable_path=chrome,args=["--enable-webgl","--enable-unsafe-swiftshader"])
            try:
                page=browser.new_page(viewport={"width":1440,"height":900})
                errors=[]
                page.on("pageerror",lambda e: errors.append(str(e)))
                page.goto(url.rstrip("/")+"/?presentation=1")
                page.wait_for_function("document.querySelector('#presentationTitle').textContent==='A world built from reality'")
                page.wait_for_function("!document.querySelector('#cameraStatus').textContent.includes('Checking')")
                assert page.locator("#countryName").inner_text()=="Spain"
                assert "49.36M" in page.locator("#presentationKPIs").inner_text()
                page.screenshot(path="/tmp/civil-presentation-earth.png")
                page.locator('[data-chapter=people]').click()
                assert page.locator("#layer").input_value()=="population"
                page.wait_for_function("document.querySelector('#strategyWorldStatus').textContent.includes('9,222 reference places')")
                page.screenshot(path="/tmp/civil-presentation-people.png")
                page.locator("#presentationAction").click()
                assert "Madrid · city" in page.locator("#strategyTileObjects").inner_text()
                assert "H3 resolution 5" in page.locator("#strategyTileIdentity").inner_text()
                page.screenshot(path="/tmp/civil-presentation-madrid.png")
                page.locator('[data-chapter=economy]').click()
                assert page.locator("#layer").input_value()=="real-gdp"
                page.locator("#presentationAction").click()
                assert page.locator("#worldYear").input_value()=="2000"
                page.locator("#presentationAction").click()
                assert page.locator("#worldYear").input_value()=="2025"
                page.screenshot(path="/tmp/civil-presentation-economy.png")
                page.locator('[data-chapter=energy]').click()
                assert page.locator("#layer").input_value()=="electricity"
                page.locator('[data-chapter=resources]').click()
                page.wait_for_function("document.querySelector('#presentationTitle').textContent==='From minerals to industry'")
                assert page.locator("#layer").input_value()=="minerals"
                assert "Lithium" in page.locator("#legend").inner_text()
                page.screenshot(path="/tmp/civil-presentation-resources.png")
                page.locator('[data-chapter=future]').click()
                assert "Hypothetical" in page.locator("#territoryScenarioResult").inner_text()
                page.locator('[data-chapter=advisors]').click()
                assert page.locator("#advisorPanel").is_visible()
                assert "49,355,143" in page.locator("#advisorCards").inner_text()
                page.screenshot(path="/tmp/civil-presentation-advisors.png")
                assert not errors,errors
                print("PASS all seven presentation chapters, Spain, real data, minerals, scenario and advisors")
            finally:
                browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--chromium");run(p.parse_args().chromium)
