import subprocess,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
s=subprocess.Popen([sys.executable,str(root/'scripts/serve_atlas.py'),'--port','0'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
try:
 url=s.stdout.readline().strip().split()[-1]
 with sync_playwright() as p:
  b=p.chromium.launch(headless=True,executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
  try:
   page=b.new_page(viewport={'width':1440,'height':900})
   errors=[];tiles=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('response',lambda r:tiles.append(r.url) if r.url.startswith('https://tiles.versatiles.org/tiles/') and r.status==200 else None)
   page.goto(url+'?world=1&renderer=cesium&detail=1',wait_until='domcontentloaded')
   page.wait_for_function("document.querySelector('#connectedStatus').textContent.includes('World ready') && document.querySelector('#mapModeTitle').textContent.includes('CESIUM')",timeout=60000)
   page.wait_for_timeout(5000)
   assert page.locator('.brief-trend').count()==3
   assert 'PLANETARY' in page.locator('#worldScale').inner_text()
   assert all(page.locator('.brief-trend path').nth(i).get_attribute('d').startswith('M') for i in range(3))
   print('Satellite',len([u for u in tiles if 'satellite-raster' in u]),flush=True)
   page.screenshot(path='/tmp/civil-detail-globe.png')
   page.fill('#connectedSearch','Madrid')
   page.locator('#connectedResults button').filter(has_text='Madrid').first.click()
   page.wait_for_timeout(2000)
   page.screenshot(path='/tmp/civil-detail-region.png')
   page.locator('#worldStreetView').click()
   page.wait_for_function("Number(document.querySelector('#worldCityCanvas').dataset.buildings)>0",timeout=60000)
   print('City',page.locator('#worldCityStatus').inner_text(),flush=True)
   page.screenshot(path='/tmp/civil-detail-city.png')
   assert any('satellite-raster' in u for u in tiles)
   assert any('osm-vector' in u for u in tiles)
   page.locator('#worldCityBack').click()
   assert not page.locator('#worldCityCanvas').is_visible()
   assert page.locator('#cesiumCanvas').is_visible()
   page.wait_for_timeout(2000)
   for _ in range(7):
    if page.locator('#worldCityCanvas').is_visible():break
    page.locator('#worldCameraZoomIn').click();page.wait_for_timeout(350)
   page.wait_for_function("Number(document.querySelector('#worldCityCanvas').dataset.buildings)>0",timeout=60000)
   print('Automatic local-scale transition',page.locator('#worldCityStatus').inner_text(),flush=True)
   page.locator('#worldCameraFlat').click()
   assert not page.locator('#worldCityCanvas').is_visible()
   assert page.locator('#canvas').is_visible()
   assert not errors,errors
   print('PASS satellite, real vector buildings, city navigation, return to globe',flush=True)
  finally:b.close()
finally:s.terminate();s.wait(timeout=10)
