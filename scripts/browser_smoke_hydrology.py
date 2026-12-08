import subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=subprocess.Popen([sys.executable,str(root/'scripts/serve_atlas.py'),'--port','0'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
try:
 url=s.stdout.readline().strip().split()[-1]
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args=['--enable-webgl','--enable-unsafe-swiftshader'])
  try:
   page=b.new_page(viewport={'width':1440,'height':900})
   errors=[];tiles=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('console',lambda m:print('CONSOLE',m.text[:350],flush=True) if m.type=='error' else None)
   page.on('response',lambda r:tiles.append(r.url) if r.url.startswith('https://mapproxy.terrascope.be/') and r.status==200 else None)
   page.goto(url+'?world=1&renderer=cesium&workspace=full',wait_until='domcontentloaded')
   page.wait_for_function("document.querySelector('#mapModeTitle').textContent.includes('CESIUM') && document.querySelector('#connectedStatus').textContent.includes('20,441 links')",timeout=60000)
   page.locator('#connectedMotion').uncheck()
   page.locator('#waterPanel > summary').click()
   page.locator('#waterRivers').check();page.locator('#waterLakes').check()
   page.wait_for_function("document.querySelector('#waterStatus').textContent.includes('2,810')",timeout=30000)
   page.wait_for_function("document.querySelector('#waterRenderStatus').textContent.includes('displayed reference features')",timeout=30000)
   page.wait_for_timeout(3000)
   print('Hydrology',page.locator('#waterRenderStatus').inner_text(),flush=True)
   page.fill('#waterSearch','Ebro')
   page.locator('#waterResults button').filter(has_text='Ebro').first.click()
   assert 'Ebro' in page.locator('#waterResults .live-event-detail').inner_text()
   page.wait_for_timeout(2500)
   page.locator('#connectedVisual > summary').click()
   page.locator('#connectedWorldCover').check()
   page.wait_for_function("document.querySelector('#connectedImageryStatus').textContent.includes('ESA WorldCover')",timeout=20000)
   page.wait_for_timeout(4000)
   print('WorldCover tiles',len(tiles),flush=True)
   assert tiles
   assert page.locator('#worldCoverLegend').is_visible()
   page.screenshot(path='/tmp/civil-worldcover-hydrology.png')
   assert '2023'==page.locator('#worldYear').input_value()
   page.locator('#worldYear').evaluate("(e)=>{e.value='2022';e.dispatchEvent(new Event('input'))}")
   page.wait_for_function("document.querySelector('#connectedFreshwaterAccount').textContent.includes('29.02')")
   page.locator('#connectedFreshwaterDetails > summary').click()
   assert '18.96' in page.locator('#connectedFreshwaterAccount').inner_text()
   page.locator('#connectedWaterWithdrawal').check()
   assert 'waterWithdrawal:' in page.locator('#connectedLayerStatus').inner_text()
   page.locator('#connectedFreshwaterPercent').evaluate("(e)=>{e.value='10';e.dispatchEvent(new Event('input'))}")
   assert '27.12' in page.locator('#connectedFreshwaterModel').inner_text()
   assert 'HYPOTHETICAL' in page.locator('#connectedCaption').inner_text()
   page.locator('#worldYear').evaluate("(e)=>{e.value='2023';e.dispatchEvent(new Event('input'))}")
   assert page.locator('#connectedFreshwaterModel').inner_text()==''
   assert page.locator('#connectedFreshwaterPercent').is_disabled()

   assert not errors,errors
   page.locator('#waterRivers').uncheck();page.locator('#waterLakes').uncheck()
   page.locator('#connectedWorldCover').uncheck()
   print('PASS water archive, geometry LOD, selection, WorldCover tiles, independent annual year',flush=True)
  finally:b.close()
finally:s.terminate();s.wait(timeout=10)
