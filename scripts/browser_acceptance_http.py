"""Real loopback HTTP and WebGL acceptance, using a complete private checkout."""
import argparse
import hashlib
import json
from pathlib import Path
import select
import subprocess
import sys
from playwright.sync_api import sync_playwright


def run(root, chrome):
    server = subprocess.Popen([sys.executable, str(root / 'scripts/serve_atlas.py'), '--port', '0'],
                              cwd=root, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    try:
        if not select.select([server.stdout], [], [], 15)[0]:
            raise RuntimeError('Local server startup timed out')
        line = server.stdout.readline().strip()
        url = line.removeprefix('Private atlas: ')
        assert url.startswith('http://127.0.0.1:') and url.endswith('/atlas/'), line
        with sync_playwright() as p:
            options = {'headless': True, 'args': ['--enable-webgl', '--enable-unsafe-swiftshader']}
            if chrome:
                options['executable_path'] = chrome
            browser = p.chromium.launch(**options)
            try:
                context = browser.new_context(viewport={'width': 1500, 'height': 1000})
                page = context.new_page()
                errors, bad_responses = [], []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('response', lambda r: bad_responses.append((r.status, r.url))
                        if r.status >= 400 and not r.url.endswith('/favicon.ico') else None)
                page.goto(url, wait_until='load')
                page.wait_for_function("document.querySelector('#wdiStatus').textContent.includes('17,460') && !document.querySelector('#worldYearPanel').hidden && !document.querySelector('#layer option[value=real-gdp]').disabled && !document.querySelector('#layer option[value=electricity]').disabled && !document.querySelector('#layer option[value=trade-exports]').disabled", timeout=30000)
                page.wait_for_function("!document.querySelector('#layer').disabled", timeout=10000)
                page.wait_for_function("!document.querySelector('#cameraStatus').textContent.includes('Checking')", timeout=15000)
                def choose_year(id_, year):
                    page.locator(id_).evaluate("(e,y)=>{e.value=String(y);e.dispatchEvent(new Event('input'))}", year)

                print('MAP camera:', page.locator('#cameraStatus').inner_text(), flush=True)
                # Native command shell controls, not simulated DOM events.
                page.select_option('#cameraMode', 'flat')
                page.locator('[data-world-mode=population]').click()
                assert page.locator('#layer').input_value() == 'population'
                assert page.locator('[data-dossier-panel=population]').is_visible()
                spain=page.locator('#territoryPicker option').filter(has_text='Spain · ESP')
                assert spain.count() == 1
                page.select_option('#territoryPicker',spain.get_attribute('value'))
                assert page.locator('#countryName').inner_text() == 'Spain'
                # Native advisor panel reuses current map context and admitted data.
                page.locator('[data-dossier-tab=advisors]').click()
                assert page.locator('#advisorPanel').is_visible()
                assert 'Spain · 2025' == page.locator('#advisorContext').inner_text()
                assert '49,355,143' in page.locator('[data-metric=population] strong').inner_text()
                assert page.locator('#advisorCards article').count() == 4
                page.locator('[data-metric=population] summary').click()
                assert page.locator('[data-metric=population] details').get_attribute('open') is not None
                page.select_option('#advisorRole','energy')
                assert '288.315 TWh' in page.locator('[data-metric=generation] strong').inner_text()
                choose_year('#worldYear',1960)
                assert page.locator('#advisorContext').inner_text() == 'Spain · 1960'
                assert page.locator('[data-metric=generation] strong').inner_text() == 'Unavailable'
                page.select_option('#advisorRole','compute')
                assert page.locator('#advisorCards article').count() == 0
                assert 'No throughput estimate inferred' in page.locator('#advisorStatus').inner_text()
                choose_year('#worldYear',2025)
                page.select_option('#advisorRole','chief')
                page.locator('[data-dossier-tab=population]').click()
                print('ADVISORS: native selection, calendar, evidence and missingness verified', flush=True)
                page.locator('#previousYear').click()
                assert page.locator('#worldYear').input_value() == '2024'
                page.locator('[data-world-mode=economy]').click()
                assert page.locator('#layer').input_value() == 'real-gdp'
                assert page.locator('[data-dossier-panel=economy]').first.is_visible()
                assert page.locator('#countryName').inner_text() == 'Spain'
                page.locator('[data-dossier-tab=overview]').click()
                assert page.locator('#territoryOverview').is_visible()
                assert 'Real GDP' in page.locator('#territoryOverview').inner_text()
                page.locator('.tool-menu summary').click()
                page.locator('#annualPairs').click()
                assert page.locator('#analysisDock').is_visible()
                assert page.locator('#canvas').is_visible()
                embedded=page.frame_locator('#analysisFrame')
                embedded.locator('#status').wait_for()
                embedded.locator('#year').wait_for()
                page.wait_for_function("document.getElementById('analysisFrame').contentDocument.getElementById('status')?.textContent.includes('21,060')",timeout=15000)
                assert embedded.locator('#year').input_value() == '2024'
                assert 'Spain (ES)' in embedded.locator('#summary').inner_text()
                page.locator('#previousYear').click()
                assert page.locator('#dockSync').is_visible()
                assert embedded.locator('#year').input_value() == '2024'
                page.locator('#dockSync').click()
                page.wait_for_function("document.getElementById('analysisFrame').contentDocument.getElementById('status')?.textContent.includes('21,060') && document.getElementById('analysisFrame').contentDocument.getElementById('year')?.value==='2023'",timeout=15000)
                assert embedded.locator('#year').input_value() == '2023'
                assert not page.locator('#dockSync').is_visible()
                page.locator('#dockClose').click()
                assert page.locator('#analysisDock').is_hidden()
                assert page.locator('#countryName').inner_text() == 'Spain'
                assert page.locator('#worldYear').input_value() == '2023'
                assert page.locator('#layer').input_value() == 'real-gdp'
                page.locator('#nextYear').click()
                page.locator('#nextYear').click()
                assert page.locator('#worldYear').input_value() == '2025'
                assert page.locator('#nextYear').is_disabled()
                page.locator('.tool-menu summary').click()
                page.locator('#civilGraph').click()
                embedded=page.frame_locator('#analysisFrame')
                page.wait_for_function("document.getElementById('analysisFrame').contentDocument.getElementById('status')?.textContent.includes('226 identities')",timeout=15000)
                embedded.locator('#identityReview').click()
                page.wait_for_function("document.getElementById('analysisFrame').contentDocument.getElementById('status')?.textContent.includes('743 source identities')",timeout=15000)
                assert embedded.locator('#identity').input_value() == 'eurostat:ES'
                assert page.locator('#dockTitle').text_content() == 'Identity review', page.locator('#dockTitle').text_content()
                assert page.locator('#analysisFrame').get_attribute('src') == 'identity-registry.html?node=eurostat%3AES'
                embedded.get_by_role('link',name='World Command').click()
                page.locator('#analysisDock').wait_for(state='hidden',timeout=10000)
                assert page.locator('#countryName').inner_text() == 'Spain'
                assert page.locator('#worldYear').input_value() == '2025'
                print('PASS native command workspace: map modes, year, territory, dossier, embedded analysis and context sync',flush=True)
                page.locator('[data-dossier-tab=history]').click()
                assert page.locator('#historyPanel').is_visible()
                assert '1,468,952,188,359.05' in page.locator('#historyValues').inner_text()
                india=page.locator('#historyComparison option').filter(has_text='India · IND')
                assert india.count()==1
                page.select_option('#historyComparison',india.get_attribute('value'))
                page.select_option('#historyMetric','population')
                assert '49,355,143 persons' in page.locator('#historyValues').inner_text()
                assert '1,463,865,525 persons' in page.locator('#historyValues').inner_text()
                assert page.locator('#historyChart [data-current-series]').count()==2
                assert page.locator('#historyChart [data-year-marker="2025"]').count()==1
                choose_year('#worldYear',1960)
                assert '30,455,000 persons' in page.locator('#historyValues').inner_text()
                assert page.locator('#historyChart [data-year-marker="1960"]').count()==1
                page.select_option('#historyMetric','generation')
                assert page.locator('#historyValues .history-value').count()==2
                assert page.locator('#historyValues').inner_text().count('Unavailable')==2
                assert page.locator('#historyChart [data-current-series]').count()==0
                assert page.locator('#historyChart [data-series]').count()>0
                choose_year('#worldYear',2025)
                assert '288.315 TWh' in page.locator('#historyValues').inner_text()
                page.select_option('#historyComparison','')
                assert page.locator('#historyValues .history-value').count()==1
                page.locator('[data-dossier-tab=economy]').click()
                assert page.locator('#historyPanel').is_hidden()
                assert page.locator('#countryName').inner_text()=='Spain'
                print('PASS native historical comparison: 11 metrics, two countries, common year and explicit gaps',flush=True)
                page.locator('[data-dossier-tab=scenario]').click()
                assert 'Spain' in page.locator('#territoryScenarioBase').inner_text()
                assert '288.315 TWh' in page.locator('#territoryScenarioBase').inner_text()
                assert '275.525 TWh' in page.locator('#territoryScenarioBase').inner_text()
                page.locator('#territoryScenarioForm input[name=newItMW]').fill('100')
                page.locator('#territoryScenarioRun').click()
                assert page.locator('#territoryScenarioRows tr').count()==11
                assert 'Hypothetical · 2035' in page.locator('#territoryScenarioResult').inner_text()
                initial=page.locator('#territoryScenarioRows tr').first.locator('td').all_inner_texts()
                assert initial==['2025','100','288.315','275.525','0','12.79'],initial
                last=page.locator('#territoryScenarioRows tr').last.locator('td').all_inner_texts()
                assert last[4]=='0.841',last
                # Scenario mode has a separate time axis and preserves the observed layer.
                observed_layer=page.locator('#layer').input_value()
                observed_frame=hashlib.sha256(page.locator('#canvas').screenshot()).hexdigest()
                page.locator('#scenarioMapToggle').click()
                assert page.locator('#mapModeTitle').text_content()=='EARTH / HYPOTHETICAL SCENARIO'
                assert page.locator('#scenarioMapYear').input_value()=='2035'
                assert page.locator('#worldYear').input_value()=='2025'
                assert 'Gray = unmodeled' in page.locator('#legend').inner_text()
                assert 'Spain' in page.locator('#legend').inner_text()
                assert observed_frame!=hashlib.sha256(page.locator('#canvas').screenshot()).hexdigest()
                page.select_option('#scenarioMapMetric','gdp')
                assert '121.9' in page.locator('#legend').inner_text()
                end_frame=hashlib.sha256(page.locator('#canvas').screenshot()).hexdigest()
                choose_year('#scenarioMapYear',2025)
                assert '100 base year = 100' in page.locator('#legend').inner_text()
                assert end_frame!=hashlib.sha256(page.locator('#canvas').screenshot()).hexdigest()
                page.select_option('#cameraMode','globe')
                page.wait_for_timeout(250)
                globe_frame=hashlib.sha256(page.locator('#globeCanvas').screenshot()).hexdigest()
                choose_year('#scenarioMapYear',2035)
                page.wait_for_timeout(250)
                assert globe_frame!=hashlib.sha256(page.locator('#globeCanvas').screenshot()).hexdigest()
                page.locator('#scenarioMapToggle').click()
                assert page.locator('#mapModeTitle').text_content()=='EARTH / OBSERVATION MODE'
                assert page.locator('#layer').input_value()==observed_layer
                assert page.locator('#worldYear').input_value()=='2025'
                page.select_option('#cameraMode','flat')
                page.locator('#scenarioMapToggle').click()
                assert page.locator('#scenarioMapControls').is_visible()
                page.locator('#territoryScenarioLinked').check()
                assert page.locator('#territoryScenarioRows tr').count()==0
                assert page.locator('#scenarioMapToggle').is_disabled()
                assert page.locator('#mapModeTitle').text_content()=='EARTH / OBSERVATION MODE'
                assert page.locator('#territoryScenarioForm input[name=demandGrowth]').is_disabled()
                page.locator('#territoryScenarioRun').click()
                assert page.locator('#territoryScenarioRows tr').count()==11
                page.locator('#scenarioMapToggle').click()
                page.locator('[data-dossier-tab=overview]').click()
                choose_year('#worldYear',1960)
                assert page.locator('#scenarioMapToggle').is_disabled()
                assert page.locator('#mapModeTitle').text_content()=='EARTH / OBSERVATION MODE'
                page.locator('[data-dossier-tab=scenario]').click()
                assert page.locator('#territoryScenarioRun').is_disabled()
                assert 'Baseline unavailable' in page.locator('#territoryScenarioBase').inner_text()
                assert page.locator('#territoryScenarioRows tr').count()==0
                choose_year('#worldYear',2025)
                assert page.locator('#territoryScenarioRun').is_enabled()
                page.locator('[data-dossier-tab=energy]').click()
                assert '275.525 TWh' in page.locator('#electricityMix').inner_text()
                assert page.locator('#worldYear').input_value()=='2025'
                assert page.locator('#countryName').inner_text()=='Spain'
                print('PASS native territorial scenario: observed baseline, new compute, linked demand, invalidation and historical isolation',flush=True)


                def pick_flat(lon, lat):
                    box = page.locator('#canvas').bounding_box()
                    scale = min(box['width']/360, box['height']/180)
                    page.mouse.click(box['x']+box['width']/2+lon*scale, box['y']+box['height']/2-lat*scale)

                page.select_option('#cameraMode', 'flat')
                page.select_option('#layer', 'population')
                choose_year('#worldYear', 1960)
                pick_flat(-3.7, 40.4)
                assert page.locator('#countryName').inner_text() == 'Spain'
                assert '30,455,000' in page.locator('#populationDossier').inner_text()
                choose_year('#worldYear', 2025)
                assert '49,355,143' in page.locator('#populationDossier').inner_text()
                page.select_option('#layer', 'gdp')
                assert '1,906,453,309,985.9' in page.locator('#gdpDossier').inner_text()
                assert '1,468,952,188,359.1' in page.locator('#realGdpDossier').inner_text()
                assert '2.8%' in page.locator('#realGdpDossier').inner_text()
                page.select_option('#layer', 'real-gdp')
                choose_year('#worldYear', 1960)
                assert '30,455,000' in page.locator('#populationDossier').inner_text()
                assert '191,405,165,865.5' in page.locator('#realGdpDossier').inner_text()
                assert 'annual real change unavailable' in page.locator('#realGdpDossier').inner_text()
                assert 'Real GDP 1960' in page.locator('#legend').inner_text()
                choose_year('#worldYear', 2025)
                page.select_option('#layer', 'gdp')
                print('PASS HTTP flat map and shared historical population/nominal/real GDP year', flush=True)
                page.select_option('#layer', 'trade-exports')
                assert '698,476,476,631.4 current USD' in page.locator('#tradeValues').inner_text()
                assert '625,571,094,598.8 current USD' in page.locator('#tradeValues').inner_text()
                assert '72,905,382,032.5 current USD' in page.locator('#tradeValues').inner_text()
                assert '122/177 features' in page.locator('#legend').inner_text()
                page.select_option('#layer', 'trade-balance')
                assert 'Green = surplus; red = deficit' in page.locator('#legend').inner_text()
                choose_year('#worldYear', 1960)
                assert '56/177 features' in page.locator('#legend').inner_text()
                assert page.locator('#annualPairs').get_attribute('href') == 'electricity-pairs.html?year=1960'
                assert page.locator('#merchandisePairs').get_attribute('href') == 'merchandise-pairs.html?year=1960'
                assert page.locator('#civilGraph').get_attribute('href') == 'civil-graph.html?year=1960'
                choose_year('#worldYear', 2025)
                page.select_option('#layer', 'gdp')
                print('PASS historical trade totals, signed balance and year selection', flush=True)
                page.select_option('#layer', 'electricity')
                assert '288.315 TWh' in page.locator('#electricityMix').inner_text()
                assert '275.525 TWh' in page.locator('#electricityMix').inner_text()
                assert '-12.79 TWh' in page.locator('#electricityMix').inner_text()
                assert '137.73 GW' in page.locator('#electricityMix').inner_text()
                assert '44.419 MtCO2e' in page.locator('#electricityMix').inner_text()
                assert '154.064 gCO2e/kWh' in page.locator('#electricityMix').inner_text()
                assert '0.1876 kWh per constant 2015 USD' in page.locator('#electricityMix').inner_text()
                assert '90/177 features' in page.locator('#legend').inner_text()
                page.select_option('#layer', 'electricity-demand')
                assert 'Historical electricity demand 2025' in page.locator('#legend').inner_text()
                page.select_option('#layer', 'electricity-capacity')
                assert 'installed capacity 2025, GW' in page.locator('#legend').inner_text()
                assert '74/177 features' in page.locator('#legend').inner_text()
                page.select_option('#layer', 'electricity-emissions')
                assert 'generation emissions 2025, MtCO2e' in page.locator('#legend').inner_text()
                page.select_option('#layer', 'electricity-intensity')
                assert 'generation carbon intensity 2025, gCO2e/kWh' in page.locator('#legend').inner_text()
                choose_year('#worldYear', 1960)
                assert 'No eligible matched observation' in page.locator('#electricityDossier').inner_text()
                assert page.locator('#electricityMix .readout').count() == 0
                assert '0/177 features' in page.locator('#legend').inner_text()
                assert '30,455,000' in page.locator('#populationDossier').inner_text()
                choose_year('#worldYear', 2025)
                page.select_option('#layer', 'gdp')
                print('PASS historical electricity generation, demand, signed imports and missing years', flush=True)

                # Start from a different selected country: a missed 3D click cannot pass.
                pick_flat(77.2, 28.6)
                assert page.locator('#countryName').inner_text() == 'India'
                assert not page.locator('#cameraMode option[value=globe]').is_disabled(), 'Native WebGL unavailable'
                page.select_option('#cameraMode', 'globe')
                canvas = page.locator('#globeCanvas')
                canvas.wait_for(state='visible')
                page.locator('#reset').click()
                page.wait_for_timeout(500)
                version = canvas.evaluate("(c)=>{const gl=c.getContext('webgl2')||c.getContext('webgl');return gl&&gl.getParameter(gl.VERSION)}")
                assert version, 'No actual graphics context'
                print('Native context:', version, flush=True)
                b = canvas.bounding_box()
                cx, cy = b['x']+b['width']/2, b['y']+b['height']/2
                page.mouse.move(cx, cy)
                page.mouse.down()
                page.mouse.move(cx+44.86, cy+52.57, steps=8)
                page.mouse.up()
                page.wait_for_timeout(500)
                page.mouse.click(cx, cy)
                assert page.locator('#countryName').inner_text() == 'Spain', 'Globe did not change selection to Spain'
                print('PASS native globe drag and India-to-Spain selection', flush=True)
                page.select_option('#layer', 'electricity')
                page.wait_for_timeout(300)
                generation_frame = hashlib.sha256(canvas.screenshot()).hexdigest()
                page.select_option('#layer', 'electricity-demand')
                page.wait_for_timeout(300)
                demand_frame = hashlib.sha256(canvas.screenshot()).hexdigest()
                assert generation_frame != demand_frame
                assert 'Historical electricity demand 2025' in page.locator('#legend').inner_text()
                print('PASS native WebGL generation and demand render different frames', flush=True)
                frames=set()
                for metric in ['electricity-capacity','electricity-emissions','electricity-intensity']:
                    page.select_option('#layer',metric)
                    page.wait_for_timeout(300)
                    frames.add(hashlib.sha256(canvas.screenshot()).hexdigest())
                assert len(frames)==3
                print('PASS native WebGL capacity, emissions and intensity views', flush=True)
                frames=set()
                for metric in ['trade-exports','trade-imports','trade-balance']:
                    page.select_option('#layer',metric)
                    page.wait_for_timeout(300)
                    frames.add(hashlib.sha256(canvas.screenshot()).hexdigest())
                assert len(frames)==3
                print('PASS native WebGL exports, imports and signed balance views', flush=True)

                page.select_option('#layer', 'real-gdp')
                assert '1,468,952,188,359.1' in page.locator('#realGdpDossier').inner_text()
                page.wait_for_timeout(300)
                before = hashlib.sha256(canvas.screenshot()).hexdigest()
                choose_year('#worldYear', 1960)
                page.wait_for_timeout(400)
                after = hashlib.sha256(canvas.screenshot()).hexdigest()
                assert before != after, 'Globe frame did not change with year'
                doc = json.loads((root / 'atlas/samples/real-gdp-reference.json').read_text())
                value = next(s['values'][0] for s in doc['series'] if s['code'] == 'ESP')
                expected = page.evaluate("(v)=>new Intl.NumberFormat('en',{maximumFractionDigits:1}).format(v)", value)
                assert expected in page.locator('#realGdpDossier').inner_text()
                print('PASS actual globe frame changes with historical real GDP year', flush=True)

                lost = canvas.evaluate("(c)=>{const gl=c.getContext('webgl2')||c.getContext('webgl');const ext=gl.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true}")
                assert lost, 'WEBGL_lose_context unavailable'
                page.wait_for_function("document.querySelector('#cameraStatus').textContent.includes('context lost')", timeout=10000)
                assert page.locator('#canvas').is_visible()
                assert canvas.is_hidden()
                assert page.locator('#cameraMode option[value=globe]').evaluate('(option) => option.disabled === true')
                assert page.locator('#cameraMode').input_value() == 'flat'
                assert page.locator('#countryName').inner_text() == 'Spain'
                assert page.locator('#layer').input_value() == 'real-gdp'
                assert page.locator('#worldYear').input_value() == '1960'
                assert expected in page.locator('#realGdpDossier').inner_text()
                print('PASS native context loss and state-preserving flat fallback', flush=True)

                for file in ['demography.html', 'compute.html', 'energy.html', 'scenario.html', 'world-graph.html']:
                    page.goto(url+file, wait_until='load')
                    if file == 'demography.html':
                        page.wait_for_function("document.querySelector('#status').textContent.includes('17,460')", timeout=15000)
                        assert page.locator('#a option').count() == 265
                        assert '49,355,143' in page.locator('#summary').inner_text()
                        page.locator('#btRun').click()
                        assert 'MAPE 0.96%' in page.locator('#btSummary').inner_text()
                    elif file == 'compute.html':
                        page.locator('#series .panel .metric').last.wait_for(timeout=15000)
                        assert '5,664 GWh' in page.locator('#series').inner_text()
                        assert '7,663 GWh' in page.locator('#series').inner_text()
                    elif file == 'energy.html':
                        page.locator('#result .readout').last.wait_for(timeout=15000)
                        assert '0.84096 TWh' in page.locator('#result').inner_text()
                        assert '112 TWh' in page.locator('#balanceResult').inner_text()
                    elif file == 'scenario.html':
                        page.wait_for_function("document.querySelector('#results').children.length>0", timeout=15000)
                        assert page.locator('#results tr').count()>0
                    elif file == 'world-graph.html':
                        page.wait_for_function("document.querySelector('#status').textContent.includes('7 evidence nodes')", timeout=15000)
                        assert page.locator('#graph rect').count()==7
                        page.select_option('#group', 'flow')
                        page.select_option('#mode', 'cbet')
                        assert '3.753 GWh' in page.locator('#detail').inner_text()
                    print('PASS HTTP', file, flush=True)
                page.goto(url+'electricity-pairs.html?year=2025', wait_until='load')
                page.wait_for_function("document.querySelector('#status').textContent.includes('21,060')", timeout=15000)
                assert page.locator('#year').input_value() == '2025'
                assert 'No observations' in page.locator('#summary').inner_text()
                assert page.locator('#rows tr').count() == 0
                page.select_option('#year','2024')
                assert '4 active directions of 52' in page.locator('#summary').inner_text()
                assert page.locator('#rows tr').count() == 4
                assert page.locator('#incoming .edge').count() == 2
                assert page.locator('#outgoing .edge').count() == 2
                row=page.locator('#rows tr').filter(has_text='France (FR) → Spain (ES)')
                assert row.count() == 1
                assert row.locator('td').all_inner_texts()[1:] == ['10,085.534','10,106.359','-20.825']
                page.locator('#zeros').check()
                assert page.locator('#rows tr').count() == 52
                page.select_option('#area','FR')
                assert 'France (FR)' in page.locator('#summary').inner_text()
                assert page.locator('#rows tr').count() == 52
                print('PASS HTTP bilateral electricity: year handoff, two independent directions and reports, zero pairs', flush=True)
                page.goto(url+'merchandise-pairs.html?year=2025', wait_until='load')
                page.wait_for_function("document.querySelector('#status').textContent.includes('30,121')", timeout=15000)
                assert page.locator('#year').input_value() == '2025'
                assert 'No observations' in page.locator('#summary').inner_text()
                assert page.locator('#rows tr').count() == 0
                page.select_option('#year','2023')
                assert '225 observed incoming' in page.locator('#summary').inner_text()
                assert '220 observed outgoing' in page.locator('#summary').inner_text()
                assert page.locator('#rows tr').count() == 40
                page.locator('#all').check()
                assert page.locator('#rows tr').count() == 445
                row=page.locator('#rows tr').filter(has_text='France (251) → Spain (724)')
                assert row.count() == 1
                assert row.locator('td').all_inner_texts()[1:] == ['46,781,298,006','5,215']
                row=page.locator('#rows tr').filter(has_text='Spain (724) → France (251)')
                assert row.count() == 1
                assert row.locator('td').all_inner_texts()[1:] == ['61,929,517,467','5,130']
                page.select_option('#area','251')
                assert 'France (251)' in page.locator('#summary').inner_text()
                print('PASS HTTP merchandise pairs: year handoff, source codes, directed values and complete observed-area view', flush=True)
                page.goto(url+'civil-graph.html?year=2025', wait_until='load')
                page.wait_for_function("document.querySelector('#status').textContent.includes('226 identities')", timeout=15000)
                assert page.locator('#year').input_value() == '2025'
                assert 'year_unavailable' in page.locator('#summary').inner_text()
                page.select_option('#year','2024')
                assert page.locator('#node').input_value() == 'eurostat:ES'
                assert '4 matching directions of 52 observed' in page.locator('#summary').inner_text()
                row=page.locator('#rows tr').filter(has_text='France (FR) → Spain (ES)')
                assert row.locator('td').all_inner_texts()[1:4] == ['10,085.534','10,106.359','-20.825']
                row.get_by_role('button',name='Inspect').click()
                evidence=json.loads(page.locator('#evidence').inner_text())
                assert evidence['edge']['source'] == 'eurostat:FR'
                assert evidence['edge']['target'] == 'eurostat:ES'
                assert evidence['edge']['measures']['importer_report'] == 10106.359
                page.select_option('#measure','importer_report')
                assert json.loads(page.locator('#query').inner_text())['measure'] == 'importer_report'
                page.locator('#zeros').check()
                assert '52 matching directions of 52 observed' in page.locator('#summary').inner_text()
                page.locator('#next').click()
                assert page.locator('#rows tr').count() == 12
                page.select_option('#layer','merchandise')
                assert page.locator('#node').input_value() == 'baci:724'
                assert 'year_unavailable' in page.locator('#summary').inner_text()
                page.select_option('#year','2023')
                page.select_option('#direction','incoming')
                assert '225 matching directions of 225 observed' in page.locator('#summary').inner_text()
                assert page.locator('#rows tr').count() == 40
                page.locator('#next').click()
                assert page.locator('#page').inner_text() == '41–80 / 225'
                page.locator('#prev').click()
                assert page.locator('#page').inner_text() == '1–40 / 225'
                page.locator('#rows tr').first.get_by_role('button',name='Inspect').click()
                evidence=json.loads(page.locator('#evidence').inner_text())
                assert evidence['edge']['target'] == 'baci:724'
                assert evidence['edge']['unit'] == 'current_USD_FOB'
                assert list(evidence['edge']['measures']) == ['harmonized_value']
                print('PASS HTTP federated graph: namespace, exact year, direction, measure, pagination and provenance', flush=True)
                assert page.locator('#identityReview').get_attribute('href') == 'identity-registry.html?node=baci%3A724'
                page.locator('#identityReview').click()
                page.wait_for_function("document.querySelector('#status').textContent.includes('743 source identities')",timeout=15000)
                assert page.locator('#identity').input_value() == 'baci:724'
                assert 'candidate · Join prohibited' in page.locator('#decision').inner_text()
                assert 'unknown, not unbounded' in page.locator('#validity').inner_text()
                assert 'ne:1159320587' in page.locator('#anchors').inner_text()
                for expected in ['wdi:ESP','ember:ESP','eurostat:ES']:
                    assert page.locator('#peers tr').filter(has_text=expected).count() == 1
                assert page.locator('#peers tr').count() == 3
                assert all('Prohibited' in x for x in page.locator('#peers tr').all_inner_texts())
                page.select_option('#namespace','wdi')
                page.select_option('#reviewStatus','aggregate')
                assert page.locator('#identity option').count() == 49
                page.select_option('#identity','wdi:WLD')
                assert 'aggregate · Join prohibited' in page.locator('#decision').inner_text()
                assert 'No geographic candidate' in page.locator('#anchors').inner_text()
                page.select_option('#namespace','eurostat')
                page.select_option('#reviewStatus','scope_mismatch')
                assert page.locator('#identity').input_value() == 'eurostat:FR'
                assert 'scope_mismatch · Join prohibited' in page.locator('#decision').inner_text()
                page.select_option('#reviewStatus','unresolved')
                assert page.locator('#identity').input_value() == 'eurostat:EL'
                assert 'No geographic candidate' in page.locator('#anchors').inner_text()
                page.select_option('#reviewStatus','ambiguous')
                assert page.locator('#identity').is_disabled()
                assert 'No identity in this selection' in page.locator('#decision').inner_text()
                print('PASS HTTP identity registry: graph handoff, peer candidates, unknown validity, aggregate and scope holds',flush=True)
                for width,height in [(900,800),(390,844)]:
                    compact=context.new_page()
                    compact.set_viewport_size({'width':width,'height':height})
                    compact.on('pageerror',lambda e: errors.append(str(e)))
                    compact.goto(url,wait_until='load')
                    compact.wait_for_function("!document.querySelector('#layer option[value=trade-exports]').disabled",timeout=15000)
                    compact.select_option('#cameraMode','flat')
                    spain=compact.locator('#territoryPicker option').filter(has_text='Spain · ESP')
                    compact.select_option('#territoryPicker',spain.get_attribute('value'))
                    compact.locator('[data-dossier-tab=history]').click()
                    compact.locator('#historyChart svg').wait_for()
                    assert compact.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    compact.locator('[data-world-mode=energy]').click()
                    compact.locator('.tool-menu summary').click()
                    assert compact.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    compact.locator('#civilGraph').click()
                    compact.wait_for_function("document.getElementById('analysisFrame').contentDocument.getElementById('status')?.textContent.includes('226 identities')",timeout=15000)
                    assert compact.locator('#map').is_visible()
                    assert compact.locator('#analysisDock').is_visible()
                    assert compact.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    compact.locator('#dockClose').click()
                    assert compact.locator('#analysisDock').is_hidden()
                    compact.close()
                print('PASS compact command workspace at 900px and 390px, no horizontal overflow',flush=True)
                print('Page errors:', json.dumps(errors), 'HTTP errors excluding favicon:', json.dumps(bad_responses), flush=True)
                assert not errors and not bad_responses, (errors, bad_responses)
                context.close()
            finally:
                browser.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', help='Path to installed Chrome/Chromium executable')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)
