import subprocess,sys,time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=subprocess.Popen([sys.executable,str(root/'scripts/serve_atlas.py'),'--port','0'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
try:
 url=s.stdout.readline().strip().split()[-1]
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  try:
   page=b.new_page(viewport={'width':1280,'height':720})
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   start=time.monotonic();page.goto(url+'?world=1&renderer=cesium',wait_until='domcontentloaded')
   page.wait_for_function("document.querySelector('#connectedStatus').textContent.includes('World ready') && document.querySelector('#mapModeTitle').textContent.includes('CESIUM')",timeout=60000)
   print('Ready seconds',round(time.monotonic()-start,2),flush=True)
   assert page.locator('#connectedSearch').is_visible()
   assert page.locator('#worldCameraBar').is_visible()
   assert not page.locator('#connectedMotion').is_checked()
   assert page.locator('#connectedFlows').input_value()=='none'
   page.wait_for_timeout(500);page.screenshot(path='/tmp/civil-explore-ready.png')
   page.get_by_role('button',name='Trade',exact=True).filter(has_text='Trade').first.click()
   assert page.locator('#connectedFlows').input_value()=='merchandise'
   assert 'connected to the world' in page.locator('#worldBrief').inner_text()
   page.locator('#connectedShock').evaluate("(e)=>{e.value='20';e.dispatchEvent(new Event('input'))}")
   assert '82.95B' in page.locator('#worldBrief').inner_text()
   page.locator('#connectedFeedback').evaluate("(e)=>{e.value='25';e.dispatchEvent(new Event('input'))}")
   assert 'Feedback 2' in page.locator('#worldBrief').inner_text()
   assert page.locator('#worldImpact').is_visible()
   assert 'Spain' in page.locator('#worldImpactTarget').inner_text()
   assert '82.95B' in page.locator('#worldImpactDirect').inner_text()
   assert page.locator('#worldImpactIndirectGroup').is_visible()
   print('Scenario',page.locator('#worldImpact').inner_text(),flush=True)
   assert 'HYPOTHETICAL' in page.locator('#connectedCaption').inner_text()
   page.wait_for_timeout(800);page.screenshot(path='/tmp/civil-explore-cascade.png')
   page.locator('#connectedReset').click()
   assert page.locator('.brief-impact').count()==0
   assert not page.locator('#worldImpact').is_visible()
   page.locator('#territoryPicker').select_option(label='Germany · DEU')
   assert 'Germany'==page.locator('#connectedName').inner_text()
   page.locator('#worldCameraFocus').click()
   page.wait_for_timeout(1700)
   page.locator('#worldCameraZoomOut').click()
   page.locator('#worldCameraHome').click()
   page.locator('#worldCameraWide').click()
   assert not page.locator('.layer-panel').is_visible()
   page.locator('#worldCameraWide').click()
   page.locator('#worldCameraFlat').click()
   assert page.locator('#canvas').is_visible()
   page.locator('#worldCameraFlat').click()
   assert page.locator('#cesiumCanvas').is_visible()
   page.locator('[data-world-preset=explore]').click()
   page.fill('#connectedSearch','Madrid')
   page.locator('#connectedResults button').filter(has_text='Madrid').first.click()
   assert 'madrid' in page.locator('#connectedSelectedPlace').inner_text().lower(),page.locator('#connectedObject').inner_text()
   page.wait_for_timeout(1800);page.screenshot(path='/tmp/civil-explore-madrid.png')
   assert not errors,errors
   print('PASS actual viewport: presets, territory, focus, zoom, reset, expanded map, flat/3D, place search',flush=True)
  finally:b.close()
finally:s.terminate();s.wait(timeout=10)
