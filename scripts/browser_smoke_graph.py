"""Offline real-browser World Graph checks using the committed research samples."""
import argparse
import base64
import json
from pathlib import Path


def module(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()


def run(root, executable=None):
    from playwright.sync_api import sync_playwright
    atlas = root / 'atlas'
    html = (atlas / 'world-graph.html').read_text(encoding='utf-8')
    tag = '<script type="module" src="world-graph-ui.mjs"></script>'
    assert html.count(tag) == 1
    html = html.replace(tag, '')
    flow = module((atlas / 'flow-sample.mjs').read_text(encoding='utf-8'))
    graph = (atlas / 'world-graph.mjs').read_text(encoding='utf-8')
    assert graph.count("'./flow-sample.mjs'") == 1
    graph = module(graph.replace("'./flow-sample.mjs'", json.dumps(flow)))
    ui = (atlas / 'world-graph-ui.mjs').read_text(encoding='utf-8')
    assert ui.count("'./world-graph.mjs'") == 1
    ui = ui.replace("'./world-graph.mjs'", json.dumps(graph))
    names = ['energy-per-person-minimal', 'urban-internet-minimal', 'electricity-integral-minimal']
    fixtures = {'./samples/'+name+'.json': (atlas / 'samples' / (name+'.json')).read_text(encoding='utf-8') for name in names}
    with sync_playwright() as p:
        opts = {'headless': True}
        if executable:
            opts['executable_path'] = executable
        browser = p.chromium.launch(**opts)
        try:
            context = browser.new_context(offline=True, viewport={'width': 1280, 'height': 900})

            def load(mode):
                page = context.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.set_content(html, timeout=10000)
                # Adapt the local fetch boundary only, not graph math or DOM rendering.
                page.evaluate('''({fixtures,mode})=>{window.fetch=async url=>{
                    if(!Object.hasOwn(fixtures,url))return new Response(null,{status:404});
                    if(mode==='missing'&&url.includes('urban-internet'))return new Response(null,{status:404});
                    if(mode==='bad-commercial'&&url.includes('electricity-integral')){
                        const d=JSON.parse(fixtures[url]);d.rows.find(r=>r.endpoint==='cbet').numeric_intervals=7;
                        return new Response(JSON.stringify(d));
                    }
                    return new Response(fixtures[url]);
                };}''', {'fixtures': fixtures, 'mode': mode})
                page.add_script_tag(type='module', content=ui)
                page.wait_for_function("!document.getElementById('status').textContent.startsWith('Loading')", timeout=10000)
                return page, errors

            page, errors = load('valid')
            assert '7 evidence nodes · 4 relations' in page.locator('#status').inner_text()
            assert page.locator('#graph rect').count() == 7
            assert page.locator('#relations button').count() == 4
            assert '5,750.843 kWh/person/year' in page.locator('#graph').text_content()
            assert page.locator('#graph').text_content().count('Input value withheld') == 2
            assert page.locator('#graph').bounding_box()['height'] > 0
            assert 'Ember' in page.locator('#detail').inner_text()
            print('PASS: real sample graph and withheld inputs')

            page.locator('#group').select_option('flow')
            assert page.locator('#graph rect').count() == 2
            assert page.locator('#relations button').count() == 1
            assert '3.548 GWh' in page.locator('#detail').inner_text()
            assert 'Energy-Charts.info / Fraunhofer ISE' in page.locator('#detail').inner_text()
            print('PASS: physical exchange relation')

            page.locator('#mode').select_option('cbet')
            assert '3.753 GWh' in page.locator('#detail').inner_text()
            assert '3.548 GWh' not in page.locator('#graph').text_content()
            assert page.locator('#relations button').inner_text() == 'Scheduled net component'
            print('PASS: separate scheduled exchange')

            page.locator('#group').select_option('digital')
            assert page.locator('#graph rect').count() == 2
            assert page.locator('#graph path[stroke-dasharray="6 5"]').count() == 1
            assert '80.315 %' in page.locator('#graph').text_content()
            assert '95.757 %' in page.locator('#graph').text_content()
            assert 'causal effect' in page.locator('#detail').inner_text()
            assert page.locator('#detail a').count() == 3
            page.locator('#group').select_option('ratio')
            page.locator('#relations button').filter(has_text='Denominator').click()
            assert page.locator('#relations button.active').inner_text() == 'Denominator'
            assert 'No independent edge quantity' in page.locator('#detail').inner_text()
            assert not errors, errors
            page.close()
            print('PASS: descriptive evidence and formula inspector')

            for mode in ('missing', 'bad-commercial'):
                page, errors = load(mode)
                assert 'Sample rejected:' in page.locator('#status').inner_text(), mode
                assert page.locator('#graph rect').count() == 0
                assert page.locator('#relations button').count() == 0
                assert not errors, errors
                page.close()
                print('PASS: rejection of '+mode)
            context.close()
        finally:
            browser.close()
    print('6/6 offline graph browser cases passed; HTTP navigation NOT tested.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)
