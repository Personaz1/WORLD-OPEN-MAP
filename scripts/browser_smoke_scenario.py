"""Offline real-browser Scenario Lab checks, not HTTP navigation."""
import argparse
import base64
from pathlib import Path


def data_module(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()


def run(root, executable=None):
    from playwright.sync_api import sync_playwright
    atlas = root / 'atlas'
    modules = {}
    for name in ('energy-model.mjs', 'scenario-engine.mjs', 'linked-scenario.mjs', 'sensitivity.mjs', 'scenario-ui.mjs'):
        source = (atlas / name).read_text(encoding='utf-8')
        for dep, url in modules.items():
            source = source.replace("'./" + dep + "'", "'" + url + "'")
        modules[name] = data_module(source)
    html = (atlas / 'scenario.html').read_text(encoding='utf-8')
    entry = '<script type="module" src="scenario-ui.mjs"></script>'
    if html.count(entry) != 1:
        raise ValueError('Scenario entry point changed')
    html = html.replace(entry, '')
    with sync_playwright() as p:
        options = {'headless': True}
        if executable:
            options['executable_path'] = executable
        browser = p.chromium.launch(**options)
        try:
            context = browser.new_context(offline=True, viewport={'width': 1280, 'height': 900})
            page = context.new_page()
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.set_content(html, timeout=10000)
            page.add_script_tag(type='module', url=modules['scenario-ui.mjs'])
            page.locator('#results tr').last.wait_for(timeout=10000)
            result = page.locator('#results tr')
            sensitivity = page.locator('#sensitivityRows tr')
            summary = page.locator('#summary')
            button = page.get_by_role('button', name='Run scenario')
            years = page.locator('[name="years"]')
            def cell(row, index):
                return result.nth(row).locator('td').nth(index).inner_text()
            assert result.count() == 10
            assert 'annual-accounting-v1' in summary.inner_text()
            assert cell(0, 5) == '0.841'
            assert cell(0, 0) == '2026', 'calendar year must not have thousands separators'
            assert sensitivity.count() == 7
            print('PASS: independent baseline')
            page.locator('#demandModel').select_option('linked')
            assert page.locator('#linkedControls').is_visible()
            assert page.locator('[name="growth.otherDemandTWh"]').is_disabled()
            assert 'linked-demand-v1' in summary.inner_text()
            assert cell(-1, 9) == '2.3309'
            assert sensitivity.count() == 8
            page.locator('#sensitivityMetric').select_option('computeDemandTWh')
            assert '1.9829 TWh/year' in page.locator('#sensitivitySummary').inner_text()
            print('PASS: linked model and sensitivity selection')
            years.fill('3')
            assert result.count() == 0 and sensitivity.count() == 0
            assert 'Run scenario' in summary.inner_text()
            page.locator('#sensitivityMetric').select_option('generationTWh')
            assert result.count() == 0, 'metric selection must not submit edited assumptions'
            button.click()
            assert result.count() == 3 and cell(-1, 0) == '2028'
            assert '10.609 TWh/year' in page.locator('#sensitivitySummary').inner_text()
            print('PASS: pending changes and explicit submission')
            years.fill('31')
            button.click()
            assert result.count() == 0 and sensitivity.count() == 0
            assert page.locator('#error').inner_text()
            years.fill('2')
            page.locator('[name="base.populationPersons"]').fill('0')
            button.click()
            assert 'Positive population' in page.locator('#error').inner_text()
            assert result.count() == 0
            page.locator('[name="base.populationPersons"]').fill('1000000')
            button.click()
            assert result.count() == 2 and page.locator('#error').inner_text() == ''
            print('PASS: invalid inputs and recovery')
            page.locator('#demandModel').select_option('independent')
            assert page.locator('#linkedControls').is_hidden()
            assert page.locator('[name="incomeElasticity"]').is_disabled()
            assert page.locator('[name="growth.otherDemandTWh"]').is_enabled()
            assert sensitivity.count() == 7
            assert not errors, errors
            print('PASS: independent mode restored')
            context.close()
        finally:
            browser.close()
    print('5/5 offline scenario browser cases passed; HTTP navigation NOT tested.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)
