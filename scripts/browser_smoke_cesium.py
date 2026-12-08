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
   page=b.new_page(viewport={'width':1440,'height':900})
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   external=[];terrain_tiles=[];image_tiles=[];failed=[]
   page.on('request',lambda r:external.append(r.url) if r.url.startswith('https://') else None)
   page.on('response',lambda r:terrain_tiles.append(r.url) if r.url.startswith('https://terrain.reearth.land/') and '.terrain' in r.url and r.status==200 else image_tiles.append(r.url) if r.url.startswith('https://gibs.earthdata.nasa.gov/') and r.status==200 else None)
   page.on('requestfailed',lambda r:failed.append(r.url))

   page.on('console',lambda m:print('CONSOLE',m.text[:350],flush=True) if m.type=='error' else None)
   page.goto(url+'?world=1&renderer=cesium&workspace=full',wait_until='domcontentloaded')
   page.wait_for_function("document.querySelector('#mapModeTitle').textContent.includes('CESIUM') && document.querySelector('#connectedStatus').textContent.includes('20,441 links')",timeout=60000)
   print('Ready',page.locator('#connectedStatus').inner_text(),flush=True)
   assert page.locator('#cesiumCanvas').is_visible()
   page.locator('#connectedMotion').uncheck()
   page.wait_for_timeout(1200)
   page.screenshot(path='/tmp/civil-cesium-world.png')
   assert not external,external
   page.locator('#liveEarth > summary').click()
   page.locator('#liveEarthEnabled').check()
   page.wait_for_function("document.querySelector('#liveEarthStatus').textContent.includes('USGS feed')",timeout=20000)
   print('Live',page.locator('#liveEarthStatus').inner_text(),flush=True)
   assert page.locator('#worldYear').input_value()=='2023'
   assert page.locator('#liveEarthResults button').count()>0
   page.locator('#liveEarthResults button').first.click()
   assert 'depth' in page.locator('.live-event-detail').inner_text()
   page.locator('#liveEarthEnabled').uncheck()
   assert 'Off' in page.locator('#liveEarthStatus').inner_text()
   page.locator('#liveEarth > summary').click()
   page.locator('#connectedVisual > summary').click()

   page.locator('#connectedOptics').select_option('night')
   page.wait_for_timeout(350)
   page.screenshot(path='/tmp/civil-cesium-optics.png')
   page.locator('#connectedOptics').select_option('natural')
   page.locator('#connectedFly').click()
   page.wait_for_timeout(2000)
   page.screenshot(path='/tmp/civil-cesium-focus.png')
   page.locator('#connectedSurface').select_option('elevation')
   page.wait_for_timeout(800)
   page.locator('#connectedSurface').select_option('reference')
   assert '20,441 links' in page.locator('#connectedStatus').inner_text()
   page.locator('#connectedShock').evaluate("(e)=>{e.value='20';e.dispatchEvent(new Event('input'))}")
   assert '82.95B' in page.locator('#connectedShockSummary').inner_text()
   assert 'HYPOTHETICAL' in page.locator('#connectedCaption').inner_text()
   page.locator('#connectedReset').click()
   if '--terrain' in sys.argv:
    page.locator('#connectedTerrain').check()
    page.wait_for_function("document.querySelector('#connectedTerrainStatus').textContent.includes('provider connected') || document.querySelector('#connectedTerrainStatus').textContent.includes('unavailable') || document.querySelector('#connectedTerrainStatus').textContent.includes('tile error')",timeout=25000)
    print('Terrain',page.locator('#connectedTerrainStatus').inner_text(),flush=True)
    page.locator('#connectedImagery').check()
    page.locator('#connectedAlps').click()
    page.wait_for_timeout(8000)
    print('Terrain tile successes',len(terrain_tiles),'NASA tile successes',len(image_tiles),flush=True)
    assert terrain_tiles,'No successful terrain tiles'
    assert image_tiles,'No successful NASA tiles'
    assert 'Regional LOD' in page.locator('#connectedLODStatus').inner_text()
    page.locator('#connectedImagery').uncheck()

    page.screenshot(path='/tmp/civil-cesium-terrain.png')
    if page.locator('#connectedTerrain').is_checked():page.locator('#connectedTerrain').uncheck()
   assert not errors,errors
   print('PASS Cesium renderer, all world archives, local imagery, optics, camera flight, scenario',flush=True)
  finally:b.close()
finally:s.terminate();s.wait(timeout=10)
