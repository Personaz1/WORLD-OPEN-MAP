"""Real browser advisor smoke, with mock inference and packaged archives only."""
import argparse
from playwright.sync_api import sync_playwright
from test_advisor_http import AdvisorHTTP


def run(chrome):
    fixture = AdvisorHTTP(methodName="test_http_real_data_mock_model")
    fixture.setUp()
    try:
        fixture.start()
        url = f"http://127.0.0.1:{fixture.server.server_port}/atlas/"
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
                page.wait_for_function("!document.querySelector('#layer').disabled")
                page.wait_for_function("!document.querySelector('#worldYearPanel').hidden")
                page.select_option("#cameraMode", "flat")
                spain = page.locator("#territoryPicker option").filter(has_text="Spain · ESP")
                page.select_option("#territoryPicker", spain.get_attribute("value"))
                page.locator("[data-dossier-tab=advisors]").click()
                page.select_option("#advisorRole", "population")
                page.wait_for_function("!document.querySelector('#advisorAsk').disabled")
                assert fixture.calls == 0, "No automatic inference allowed"
                page.fill("#advisorQuestion", "Population?")
                page.click("#advisorAsk")
                page.wait_for_function("document.querySelector('#advisorAnswer').textContent.includes('Mock interpretation')")
                answer = page.locator("#advisorAnswer")
                assert "49,355,143 persons" in answer.inner_text()
                assert "Unverified model interpretation" in answer.inner_text()
                assert "Evidence:" in answer.text_content()
                assert fixture.calls == 2
                assert fixture.ledger.status()["micros"] == 20
                page.locator("#previousYear").click()
                assert answer.inner_text() == ""
                assert fixture.calls == 2
                assert not errors, errors
                print("PASS browser -> same-origin advisor API -> budgeted mock model -> real archive -> evidence report")
            finally:
                browser.close()
    finally:
        fixture.doCleanups()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    run(parser.parse_args().chromium)
