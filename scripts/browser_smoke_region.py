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
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(url+'?world=1&renderer=cesium&detail=1&region=costa-blanca',wait_until='domcontentloaded')
   page.wait_for_function("document.querySelector('#connectedStatus').textContent.includes('World ready') && document.querySelector('#mapModeTitle').textContent.includes('CESIUM')",timeout=60000)
   assert page.locator('#regionalStory').is_visible()
   page.wait_for_timeout(5500)
   page.screenshot(path='/tmp/civil-costa-blanca.png')
   assert 'Arrive' in page.locator('#regionalTitle').inner_text()
   page.locator('#regionalNext').click()
   assert 'Travel down' in page.locator('#regionalTitle').inner_text()
   page.locator('#regionalPlay').click()
   page.wait_for_timeout(2000)
   assert page.locator('#regionalPlay').inner_text()=='Pause'
   page.screenshot(path='/tmp/civil-costa-network.png')
   page.locator('#regionalPlay').click()
   page.locator('#regionalStorySelect').select_option('salt')
   page.wait_for_timeout(3000)
   page.locator('#regionalNext').click()
   page.wait_for_timeout(2500)
   assert 'crystallisation' in page.locator('#regionalTitle').inner_text()
   page.screenshot(path='/tmp/civil-costa-salt.png')
   page.locator('#regionalExplore').click()
   page.wait_for_function("Number(document.querySelector('#worldCityCanvas').dataset.buildings)>0",timeout=45000)
   print(page.locator('#worldCityStatus').inner_text(),flush=True)
   page.locator('#worldCityBack').click()
   page.locator('#regionalClose').click()
   assert not page.locator('#regionalStory').is_visible()
   page.locator('#worldCameraHome').click()
   assert not errors,errors
   print('PASS regional story, chapter navigation, animation, local 3D, global return',flush=True)
  finally:b.close()
finally:s.terminate();s.wait(timeout=10)
