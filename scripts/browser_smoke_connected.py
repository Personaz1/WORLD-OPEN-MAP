import subprocess,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=subprocess.Popen([sys.executable,str(root/'scripts/serve_atlas.py'),'--port','0'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
try:
 url=s.stdout.readline().strip().split()[-1]
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args=['--enable-webgl','--enable-unsafe-swiftshader'])
  try:
   page=b.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
   page.goto(url+'?world=1',wait_until='domcontentloaded')
   page.wait_for_function("document.querySelector('#connectedStatus').textContent.includes('20,441 links')")
   page.wait_for_function("document.querySelector('#connectedName').textContent==='Spain'")
   assert page.locator('#cameraMode').input_value()=='globe'
   assert page.locator('#connectedLinks button').count()>5
   c=page.locator('#globeCanvas');a=hashlib.sha256(c.screenshot()).hexdigest();page.wait_for_timeout(500);assert hashlib.sha256(c.screenshot()).hexdigest()!=a
   page.screenshot(path='/tmp/civil-connected-world.png')
   page.wait_for_function("document.querySelector('#connectedLayerStatus').textContent.includes('9,222 enabled place records')")
   assert 'realGdp:' in page.locator('#connectedLayerStatus').inner_text()
   page.wait_for_function("document.querySelector('#connectedGeologyStatus').textContent.includes('3,161 approximate points')")
   assert page.locator('#connectedGeologyCode option').count()==121
   assert '3,161 enabled geological points' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedGeology').uncheck()
   assert '0 enabled geological points' in page.locator('#connectedLayerStatus').inner_text()
   assert 'generation:' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedGeology').check()
   page.locator('#connectedGeologyCode').select_option('Cu')
   assert '3,161 enabled geological points' not in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedGeologyCode').select_option('')
   page.fill('#connectedSearch','Las Cruces')
   page.locator('#connectedResults button').filter(has_text='Las Cruces · deposit').first.click()
   assert 'geological occurrence' in page.locator('#connectedObject').inner_text().lower()
   assert 'Approximate H3 R4' in page.locator('#connectedObject').inner_text()
   assert 'Copper' in page.locator('#connectedObject').inner_text()
   page.fill('#connectedSearch','Atlantic coastal plain phosphate province, Noranda')
   page.locator('#connectedResults button').filter(has_text='no coordinates').first.click()
   assert 'retained in catalog, not placed on globe' in page.locator('#connectedObject').inner_text()
   page.select_option('#territoryPicker',label='Spain · ESP')
   page.fill('#connectedSearch','Madrid')
   page.locator('#connectedResults button').filter(has_text='Madrid · city').first.click()

   page.wait_for_function("document.querySelector('#connectedDevelopment').textContent.includes('95.45')")
   assert 'Life expectancy' in page.locator('#connectedDevelopment').inner_text()
   assert page.locator('#connectedStories details').count()==5
   page.locator('#connectedStories summary').filter(has_text='How much of society').click()
   assert '95.45' in page.locator('#connectedStories').inner_text()
   assert '4.55 percentage points' in page.locator('#connectedStories').inner_text()
   assert 'correlation as causation' in page.locator('#connectedStories').inner_text()
   page.locator('#connectedStories summary').filter(has_text='How much of society').click()
   page.locator('#connectedLayers details summary').click()
   page.locator('#connectedInternet').check()
   assert 'internet:' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedInternet').uncheck()
   page.locator('#sourceInventory > summary').click()
   page.wait_for_function("document.querySelector('#inventoryStatus').textContent.includes('2,634 registry entries')")
   page.fill('#inventoryQuery','World Bank')
   page.select_option('#inventoryOrigin','dot')
   assert page.locator('#inventoryResults details').count()>0
   page.locator('#sourceInventory > summary').click()

   assert 'generation:' in page.locator('#connectedLayerStatus').inner_text()
   assert 'minerals:' in page.locator('#connectedLayerStatus').inner_text()
   assert 'USGS 2025 reference' in page.locator('#connectedLayerStatus').inner_text()
   assert '2023' in page.locator('#worldYear').input_value()
   page.locator('#connectedMineralYear').select_option('exact')
   assert 'USGS 2023 reference' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedMineralYear').select_option('2025')
   page.locator('#connectedMotion').uncheck()
   page.locator('#connectedEconomy').uncheck()
   assert 'realGdp:' not in page.locator('#connectedLayerStatus').inner_text()
   assert 'generation:' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedEconomy').check()
   page.locator('#connectedPorts').uncheck()
   assert '8,141 enabled place records' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedPorts').check()
   page.locator('#connectedSurface').select_option('elevation')
   page.screenshot(path='/tmp/civil-connected-relief.png')
   assert 'generation:' in page.locator('#connectedLayerStatus').inner_text()
   assert page.locator('#connectedLinks button').count()>5
   page.locator('#connectedSurface').select_option('reference')
   page.locator('#connectedMotion').check()
   page.screenshot(path='/tmp/civil-connected-layers.png')

   page.locator('#connectedShock').evaluate("(e)=>{e.value='20';e.dispatchEvent(new Event('input'))}")
   assert '82.95B' in page.locator('#connectedShockSummary').inner_text()
   assert 'HYPOTHETICAL' in page.locator('#connectedCaption').inner_text()
   page.locator('#connectedLinks button').filter(has_text='← Germany').first.click()
   assert page.locator('#connectedName').inner_text()=='Germany'
   assert 'Modeled supplier export change' in page.locator('#connectedMetrics').inner_text()
   assert 'Spain import shock' in page.locator('#connectedShockSummary').inner_text()
   assert 'HYPOTHETICAL' in page.locator('#connectedCaption').inner_text()
   page.screenshot(path='/tmp/civil-connected-shock.png')
   page.locator('#connectedReset').click()
   page.fill('#connectedSearch','Madrid');page.locator('#connectedResults button').filter(has_text='Madrid · city').first.click()
   assert 'H3' in page.locator('#connectedObject').inner_text()
   page.screenshot(path='/tmp/civil-connected-madrid.png')
   page.locator('#worldYear').evaluate("(e)=>{e.value='2025';e.dispatchEvent(new Event('input'))}")
   assert page.locator('#connectedShock').is_disabled()
   assert not errors,errors
   print('PASS connected 3D world, animated links, import shock, H3 object search, exact-year missingness')
  finally:b.close()
finally:s.terminate();s.wait(timeout=10)
