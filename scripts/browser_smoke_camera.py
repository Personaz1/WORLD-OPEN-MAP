"""Offline browser check of actual camera controller; not a 3D rendering test."""
import argparse
import base64
import json
from pathlib import Path


HTML = '''<style>[hidden]{display:none!important}</style>
<select id="mode"><option value="flat">Flat</option><option value="globe">Globe</option></select>
<p id="status"></p><canvas id="flat" width="320" height="180"></canvas><canvas id="globe" width="320" height="180" hidden></canvas>
<input id="year" type="number" value="1990"><p id="country">ESP</p>'''


def run(root, executable=None):
    from playwright.sync_api import sync_playwright
    source = (root / 'atlas/camera-controller.mjs').read_bytes()
    module = 'data:text/javascript;base64,' + base64.b64encode(source).decode()
    with sync_playwright() as p:
        opts = {'headless': True}
        if executable:
            opts['executable_path'] = executable
        browser = p.chromium.launch(**opts)
        try:
            for case in ('unavailable', 'lost', 'pending'):
                page = browser.new_page()
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.set_content(HTML)
                page.add_script_tag(type='module', content='import {createCameraController} from ' + json.dumps(module) + ''';
const $=id=>document.getElementById(id);
window.setup=async function(caseName){
  const flat=$('flat'),globe=$('globe'),mode=$('mode');
  const state={view:null,stops:0,draws:0,schedules:0};window.state=state;
  const candidate={schedule(){state.schedules++;},stop(){state.stops++;}};
  const ctl=createCameraController({flatCanvas:flat,globeCanvas:globe,mode,status:$('status'),
    onGlobe:v=>{state.view=v;},redraw:()=>{state.draws++;const ctx=flat.getContext('2d');ctx.fillStyle='#2671aa';ctx.fillRect(0,0,320,180);},
    createGlobe:async()=>{
      if(caseName==='unavailable'){
        // Request a native context; use an injected initialization error on supported hardware.
        state.nativeWebGL=!!(globe.getContext('webgl2')||globe.getContext('webgl'));
        throw Error(state.nativeWebGL?'Injected initialization failure':'No native WebGL');
      }
      if(caseName==='pending')return await new Promise(resolve=>{window.finish=()=>resolve(candidate);});
      return candidate;
    }});
  window.pendingInit=ctl.init();if(caseName!=='pending')await window.pendingInit;
};''')
                page.wait_for_function("typeof window.setup==='function'")
                page.evaluate('(c)=>window.setup(c)', case)
                if case == 'lost':
                    assert page.locator('#flat').is_hidden()
                    assert page.locator('#globe').is_visible()
                    page.locator('#mode').select_option('flat')
                    assert page.locator('#flat').is_visible()
                    page.locator('#mode').select_option('globe')
                    assert page.locator('#globe').is_visible()
                if case != 'unavailable':
                    page.locator('#globe').dispatch_event('webglcontextlost')
                    if case == 'pending':
                        page.evaluate('async()=>{window.finish();await window.pendingInit;}')
                    assert page.evaluate('window.state.stops') == 1
                    assert 'context lost' in page.locator('#status').inner_text()
                else:
                    assert 'unavailable' in page.locator('#status').inner_text()
                    print('Native WebGL available:', page.evaluate('window.state.nativeWebGL'))
                assert page.locator('#flat').is_visible()
                assert page.locator('#globe').is_hidden()
                assert page.locator('#mode').input_value() == 'flat'
                assert page.locator('#mode option[value=globe]').is_disabled()
                assert page.locator('#year').input_value() == '1990'
                assert page.locator('#country').inner_text() == 'ESP'
                assert page.evaluate("Array.from(document.getElementById('flat').getContext('2d').getImageData(0,0,1,1).data)") == [38,113,170,255]
                assert page.evaluate('window.state.view===null')
                assert not errors, errors
                print('PASS:', case)
                page.close()
        finally:
            browser.close()
    print('3/3 camera-controller browser cases passed; renderer success/loss were simulated, no globe drawing tested.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium')
    args = parser.parse_args()
    run(Path(__file__).resolve().parents[1], args.chromium)
