"""Offline Chromium DOM/SVG smoke check of Compute Intelligence, not URL integration."""
import argparse
import base64
import json
from pathlib import Path
import subprocess


def data_module(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()


def verified_catalog(root):
    # Use the actual Node catalog loader and pinned fixtures; no network fetch.
    script = '''
import {readFile} from 'node:fs/promises';
const {CATALOG,loadComputeCatalog}=await import(process.argv[1]);
const c=await loadComputeCatalog(async url=>new Response(await readFile(url)));
console.log(JSON.stringify({entries:CATALOG.entries, id:c.id, series:[...c.series]}));
'''
    result = subprocess.run(['node', '--input-type=module', '-e', script,
                             (root / 'atlas/compute-catalog.mjs').as_uri()],
                            check=True, capture_output=True, text=True, timeout=30)
    return json.loads(result.stdout)


def run(root, executable=None):
    from playwright.sync_api import sync_playwright
    atlas = root / 'atlas'
    catalog = verified_catalog(root)
    html = (atlas / 'compute.html').read_text(encoding='utf-8')
    script_tag = '<script type="module" src="compute-ui.mjs"></script>'
    if html.count(script_tag) != 1:
        raise ValueError('Compute entry point changed; review smoke harness')
    html = html.replace(script_tag, '')
    ui = (atlas / 'compute-ui.mjs').read_text(encoding='utf-8')
    model = data_module((atlas / 'compute.mjs').read_text(encoding='utf-8'))
    for spec in ("'./compute.mjs'", "'./compute-catalog.mjs'"):
        if ui.count(spec) != 1:
            raise ValueError('Compute imports changed; review smoke harness')

    with sync_playwright() as p:
        options = {'headless': True}
        if executable:
            options['executable_path'] = executable
        browser = p.chromium.launch(**options)
        try:
            context = browser.new_context(offline=True, viewport={'width': 1280, 'height': 900})
            for failure in (False, True):
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                try:
                    page.set_content(html, timeout=10000)
                    # Only the catalog-loading boundary is adapted. Actual model, HTML,
                    # and UI renderer execute in Chromium's real DOM and SVG engine.
                    injected = 'const c=' + json.dumps(catalog, ensure_ascii=True) + ';\n'
                    injected += 'export const CATALOG={entries:c.entries};\n'
                    injected += ('export async function loadComputeCatalog(){throw Error("synthetic rejection");}'
                                 if failure else
                                 'export async function loadComputeCatalog(){return {id:c.id,series:new Map(c.series)};}')
                    source = ui.replace("'./compute.mjs'", json.dumps(model)).replace(
                        "'./compute-catalog.mjs'", json.dumps(data_module(injected)))
                    page.add_script_tag(type='module', content=source)
                    if failure:
                        page.locator('#series .error').wait_for(timeout=10000)
                        assert 'synthetic rejection' in page.locator('#series .error').inner_text()
                        assert page.locator('#series .panel').count() == 0
                    else:
                        page.locator('#series .panel .metric').last.wait_for(timeout=10000)
                        panels = page.locator('#series .panel')
                        assert panels.count() == 2
                        assert panels.nth(0).locator('h2').inner_text() == 'Netherlands'
                        assert panels.nth(1).locator('h2').inner_text() == 'Ireland'
                        assert panels.nth(0).locator('.metric').inner_text() == '5,664 GWh'
                        assert panels.nth(1).locator('.metric').inner_text() == '7,663 GWh'
                        assert panels.nth(0).locator('tbody tr').count() == 9
                        assert panels.nth(1).locator('tbody tr').count() == 2
                        assert 'provisional' in panels.nth(0).locator('tbody tr').last.inner_text()
                        assert 'unspecified' in panels.nth(1).locator('tbody tr').last.inner_text()
                        assert panels.nth(0).locator('svg circle').count() == 9
                        assert panels.nth(1).locator('svg circle').count() == 2
                        assert all(panel.locator('svg').bounding_box()['height'] > 0 for panel in [panels.nth(0), panels.nth(1)])
                        assert 'Statistics Netherlands (CBS)' in panels.nth(0).locator('.credits').inner_text()
                        assert 'Central Statistics Office Ireland (CSO)' in panels.nth(1).locator('.credits').inner_text()
                        assert page.locator('#series .error').count() == 0
                    assert not errors, errors
                    print('PASS: ' + ('catalog rejection UI' if failure else 'national series DOM/SVG rendering'))
                finally:
                    page.close()
            context.close()
        finally:
            browser.close()
    print('2/2 offline browser cases passed; HTTP navigation and in-browser catalog fetch NOT tested.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', help='Optional installed Chromium executable')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)


if __name__ == '__main__':
    main()
