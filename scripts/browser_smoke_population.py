"""Offline Population UI smoke test with pinned real reference and synthetic edge cases."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory


def encoded(doc):
    return (json.dumps(doc, ensure_ascii=False, indent=2) + '\n').encode()


def digest(body):
    return hashlib.sha256(body).hexdigest()


def fixture(root, last):
    first = 2000
    rows = []
    gaps = {'AAA': [], 'BBB': []}
    for code in gaps:
        for year in range(first, last + 1):
            if code == 'BBB' and year == 2002:
                gaps[code].append(year)
                continue
            value = 100 * 2 ** (year - first) if code == 'AAA' else 500
            if code == 'BBB' and year == 2001:
                value = None
            flag = 'F' if code == 'BBB' and year >= 2003 else ''
            rows.append(dict(economy_id=code, year=year, value=value,
                             indicator_id='SP.POP.TOTL', source_id='2', normalized_unit='persons',
                             availability='reported_null' if value is None else 'present', api_obs_status=flag,
                             observation_kind='not_available' if value is None else
                             'forecast_flagged_by_provider' if flag else 'midyear_de_facto_estimate'))
    def series(rs, gs):
        return dict(schema='civilization_os_wdi_annual_series_v1', indicator_id='SP.POP.TOTL', source_id='2',
                    last_updated_as_reported='2026-01-01', rows=rs, requested_without_response=gs)
    docs = {'annual-series.json': series(rows, gaps), 'aggregates.json': series([], {}),
            'unclassified.json': series([], {}), 'publisher-roster.json': {'scope_source_id': '2', 'entries': {
                c: {'publisher_code': c, 'kind': 'publisher_economy', 'publisher_country_label': 'Synthetic ' + c} for c in gaps}},
            'coverage.json': {}}
    bodies = {key: encoded(docs[key]) for key in sorted(docs)}
    files = {key: {'sha256': digest(body), 'bytes': len(body)} for key, body in bodies.items()}
    vintage = digest(encoded({key: value['sha256'] for key, value in files.items()}))
    provenance = dict(schema='civilization_os_wdi_annual_provenance_v1', indicator_id='SP.POP.TOTL', source_id='2',
                      last_updated_as_reported='2026-01-01', request={'first_year': first, 'last_year': last},
                      coverage_group_totals={key: {'observations': len(rows) if key == 'publisher_economy' else 0}
                                             for key in ('publisher_economy', 'publisher_aggregate', 'unclassified')},
                      worldbank_total_observations=len(rows), files=files,
                      normalized_sha256=files['annual-series.json']['sha256'], attribution='Synthetic test data; not WDI observations')
    meta = encoded(provenance)
    run = digest(meta)
    base = 'vintages/' + vintage + '/'
    artifacts = {'latest.json': encoded(dict(vintage=vintage, run=run, annual_series=base + 'annual-series.json')),
                 base + 'runs/' + run + '/provenance.json': meta,
                 **{base + key: body for key, body in bodies.items()}}
    for path, body in artifacts.items():
        target = root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(body)


def verified(root, directory):
    script = '''
import {readFile,readdir} from 'node:fs/promises';
import {join,relative,basename} from 'node:path';
const {loadGlobal}=await import(process.argv[1]);
const root=process.argv[2];
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else{const b=await readFile(p);out.push({webkitRelativePath:basename(root)+'/'+relative(root,p),size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)});}}return out;}
const d=await loadGlobal(await walk(root));
console.log(JSON.stringify({...d,index:[...d.index].map(([k,v])=>[k,[...v]])}));
'''
    result = subprocess.run(['node', '--input-type=module', '-e', script,
                             (root / 'atlas/demography.mjs').as_uri(), str(directory)],
                            check=True, capture_output=True, text=True, timeout=30)
    return json.loads(result.stdout)


def verified_reference(root):
    script = '''
import {readFile} from 'node:fs/promises';
const {loadPopulationReference}=await import(process.argv[1]);
const d=await loadPopulationReference(async url=>new Response(await readFile(url)));
console.log(JSON.stringify({...d,index:[...d.index].map(([k,v])=>[k,[...v]])}));
'''
    result = subprocess.run(['node', '--input-type=module', '-e', script,
                             (root / 'atlas/population-reference.mjs').as_uri()],
                            check=True, capture_output=True, text=True, timeout=30)
    return json.loads(result.stdout)


def module(source):
    return 'data:text/javascript;base64,' + base64.b64encode(source.encode()).decode()


def run(root, executable):
    from playwright.sync_api import sync_playwright
    atlas = root / 'atlas'
    html = (atlas / 'demography.html').read_text(encoding='utf-8')
    entry = '<script type="module" src="demography-ui.mjs"></script>'
    assert html.count(entry) == 1
    ui = (atlas / 'demography-ui.mjs').read_text(encoding='utf-8')
    with TemporaryDirectory() as tmp:
        folders = {name: Path(tmp) / name for name in ('long', 'short', 'tiny', 'rejected')}
        catalogs = {}
        for name, last in [('long', 2010), ('short', 2003), ('tiny', 2001)]:
            fixture(folders[name], last)
            catalogs[name] = verified(root, folders[name])
        folders['rejected'].mkdir()
        (folders['rejected'] / 'bad.txt').write_text('not an export')
        # Browser about:blank has no crypto.subtle. Node verified exact synthetic files;
        # adapt only loadGlobal, leaving timeline, chart and both model modules unchanged.
        original = (atlas / 'demography.mjs').read_text(encoding='utf-8')
        adapter = 'export {timeline,segments} from ' + json.dumps(module(original)) + ';\n'
        adapter += 'const fixtures=' + json.dumps(catalogs) + ';\n'
        adapter += '''export async function loadGlobal(files){const name=files[0]?.webkitRelativePath.split('/')[0];if(!Object.hasOwn(fixtures,name))throw Error('synthetic rejection');const d=fixtures[name];return {...d,index:new Map(d.index.map(([k,v])=>[k,new Map(v)]))};}'''
        reference = 'const d=' + json.dumps(verified_reference(root)) + ';\n'
        reference += 'export async function loadPopulationReference(){return {...d,index:new Map(d.index.map(([k,v])=>[k,new Map(v)]))};}'
        baseline = module((atlas / 'backtest.mjs').read_text(encoding='utf-8'))
        rolling = module((atlas / 'rolling-backtest.mjs').read_text(encoding='utf-8').replace("'./backtest.mjs'", json.dumps(baseline)))
        for name, url in [('population-reference.mjs', module(reference)), ('demography.mjs', module(adapter)), ('backtest.mjs', baseline), ('rolling-backtest.mjs', rolling)]:
            spec = "'./" + name + "'"
            assert ui.count(spec) == 1
            ui = ui.replace(spec, json.dumps(url))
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
                page.set_content(html.replace(entry, ''), timeout=10000)
                page.add_script_tag(type='module', content=ui)
                page.wait_for_function("typeof document.getElementById('folder').onchange === 'function'")
                def load(name):
                    page.locator('#folder').set_input_files(str(folders[name]))
                    page.locator('#controls').wait_for(state='visible', timeout=10000)
                page.locator('#controls').wait_for(state='visible', timeout=10000)
                assert page.locator('#a option').count() == 265
                assert page.locator('#rows tr').count() == 66
                assert '49,355,143' in page.locator('#summary').inner_text()
                assert '17,460 values' in page.locator('#status').inner_text()
                page.locator('#b').select_option('WLD')
                assert '8,215,424,893' in page.locator('#summary').inner_text()
                page.locator('#btRun').click()
                assert 'Compound: MAE' in page.locator('#btSummary').inner_text()
                assert 'MAPE 0.96%' in page.locator('#btSummary').inner_text()
                assert 'does not retain original WDI observation-status flags' in page.locator('#btSummary').inner_text()
                print('PASS: real historical reference and default backtest')
                load('long')
                assert page.locator('#rows tr').count() == 11
                assert 'Synthetic test data' in page.locator('#credits').inner_text()
                page.locator('#b').select_option('BBB')
                assert 'Reported null' in page.locator('#rows tr').nth(1).inner_text()
                assert 'Not returned' in page.locator('#rows tr').nth(2).inner_text()
                assert page.locator('#chart polyline[stroke-dasharray="5 4"]').count() == 1
                print('PASS: comparison, gaps and forecast rendering')
                page.locator('#btRun').click()
                assert page.locator('#btRows tr').count() == 5
                assert '5/5 eligible holdout years' in page.locator('#btSummary').inner_text()
                assert 'Compound: MAE 0 persons' in page.locator('#btSummary').inner_text()
                page.locator('#rollRun').click()
                assert page.locator('#rollRows tr').count() == 5
                assert '1/1 training windows eligible' in page.locator('#rollSummary').inner_text()
                print('PASS: fixed and rolling evaluation')
                page.locator('#a').select_option('BBB')
                assert page.locator('#btRows tr').count() == 0 and page.locator('#rollRows tr').count() == 0
                page.locator('#btRun').click()
                assert 'Evaluation unavailable' in page.locator('#btSummary').inner_text()
                page.locator('#rollRun').click()
                assert '0/1 training windows eligible' in page.locator('#rollSummary').inner_text()
                print('PASS: ineligible training and selection reset')
                load('short')
                page.locator('#btRun').click()
                assert page.locator('#btRows tr').count() == 1, 'short range needs feasible default window'
                page.locator('#rollRun').click()
                assert page.locator('#rollRows tr').count() == 1
                print('PASS: feasible short-range defaults')
                load('tiny')
                assert page.locator('#rows tr').count() == 2
                assert page.locator('#btRun').is_disabled() and page.locator('#rollRun').is_disabled()
                assert 'at least four' in page.locator('#btSummary').inner_text()
                print('PASS: too-short range stays viewable')
                page.locator('#folder').set_input_files(str(folders['rejected']))
                page.locator('#controls').wait_for(state='hidden')
                assert 'Rejected: synthetic rejection' in page.locator('#status').inner_text()
                load('long')
                assert page.locator('#btRun').is_enabled() and page.locator('#rollRun').is_enabled()
                page.locator('#referenceRun').click()
                page.wait_for_function("document.getElementById('status').textContent.includes('17,460 values')")
                assert page.locator('#rows tr').count() == 66
                assert not errors, errors
                print('PASS: rejected import and recovery')
                context.close()
            finally:
                browser.close()
    print('7/7 offline population browser cases passed; actual browser file checks and HTTP navigation NOT tested.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)
