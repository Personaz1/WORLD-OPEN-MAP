"""Offline real-browser energy form checks; not HTTP navigation."""
import argparse
import base64
from pathlib import Path


def data_module(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()


def run(root, executable=None):
    from playwright.sync_api import sync_playwright
    atlas = root / 'atlas'
    html = (atlas / 'energy.html').read_text(encoding='utf-8')
    entry = '<script type="module" src="energy-ui.mjs"></script>'
    if html.count(entry) != 1:
        raise ValueError('Energy entry point changed')
    html = html.replace(entry, '')
    ui = (atlas / 'energy-ui.mjs').read_text(encoding='utf-8')
    for name in ('grid-balance.mjs', 'energy-model.mjs'):
        spec = "'./" + name + "'"
        if ui.count(spec) != 1:
            raise ValueError('Energy import changed: ' + name)
        ui = ui.replace(spec, "'" + data_module((atlas / name).read_text(encoding='utf-8')) + "'")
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
            page.add_script_tag(type='module', content=ui)
            page.locator('#result .readout').last.wait_for(timeout=10000)

            def result(panel, label):
                return page.locator(panel + ' .readout').filter(has_text=label).locator('strong').inner_text()

            assert result('#result', 'Facility energy') == '0.84096 TWh'
            assert result('#balanceResult', 'Supply') == '112 TWh'
            assert result('#balanceResult', 'Uses') == '112 TWh'
            assert result('#balanceResult', 'Accounting residual') == '0 TWh'
            print('PASS: default annual accounting')

            page.locator('#hours').select_option('8784')
            assert result('#result', 'Facility energy') == '0.843264 TWh'
            page.locator('#reference').fill('10')
            assert result('#result', 'Share of reference generation') == '8.43264 %'
            page.locator('#reference').fill('0')
            assert result('#result', 'Share of reference generation') == 'Not available'
            print('PASS: leap year and denominator handling')

            page.locator('#capacity').fill('-1')
            assert 'Check capacity' in page.locator('#error').inner_text()
            assert page.locator('#result .readout').count() == 0
            page.locator('#capacity').fill('0')
            assert result('#result', 'Facility energy') == '0 TWh'
            assert page.locator('#error').inner_text() == ''
            print('PASS: invalid and zero compute capacity')

            loss = page.locator('#balance-lossesTWh')
            loss.fill('')
            assert 'Incomplete: lossesTWh' in page.locator('#balanceStatus').inner_text()
            assert result('#balanceResult', 'Accounting residual') == 'Not available'
            loss.fill('0')
            assert result('#balanceResult', 'Accounting residual') == '6 TWh'
            loss.fill('-1')
            assert 'Calculation rejected' in page.locator('#balanceStatus').inner_text()
            assert page.locator('#balanceResult .readout').count() == 0
            print('PASS: missing, zero and negative balance inputs')

            loss.fill('')
            loss.press_sequentially('e')
            assert loss.evaluate('(el) => el.validity.badInput')
            assert 'Calculation rejected' in page.locator('#balanceStatus').inner_text()
            assert page.locator('#balanceResult .readout').count() == 0
            loss.fill('6')
            assert result('#balanceResult', 'Accounting residual') == '0 TWh'
            reference = page.locator('#reference')
            reference.fill('')
            reference.press_sequentially('e')
            assert reference.evaluate('(el) => el.validity.badInput')
            assert 'Check reference' in page.locator('#error').inner_text()
            assert page.locator('#result .readout').count() == 0
            reference.fill('')
            assert result('#result', 'Share of reference generation') == 'Not available'
            assert page.locator('#error').inner_text() == ''
            print('PASS: malformed numeric input rejected and recovery')
            assert not errors, errors
            context.close()
        finally:
            browser.close()
    print('5/5 offline energy browser cases passed; HTTP navigation NOT tested.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)
