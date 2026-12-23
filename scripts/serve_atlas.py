"""Loopback-only, explicit-asset server for the private Civilization OS atlas."""
import argparse
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

# No directory listing, wildcard directory rules, or arbitrary local file reads.
ATLAS = '''model-skill-map.mjs regional-water-budget.mjs regional-season.mjs regional-population.mjs chat.html chat.mjs agents.html agents.mjs agents.css experimental/evidence.html evidence.mjs evidence.css index.html atlas.js presentation.css presentation.mjs connected-world.mjs world-story.mjs decision-journal.mjs council.mjs simulation.mjs transition.mjs connected-ui.mjs cesium-world.mjs regional-story.mjs city-view.mjs live-earth.mjs water-reference.mjs freshwater.mjs food.mjs food-balance.mjs world-layers.mjs development.mjs world-meaning.mjs energy-metabolism.mjs sector-energy.mjs carrier-energy.mjs material-flow.mjs industry.mjs geology.mjs inventory-ui.mjs strategy-map.mjs strategy-world.mjs strategy-world-ui.mjs strategy-terrain.mjs resources.mjs minerals.mjs mineral-map.mjs minerals-ui.mjs advisor-panel.mjs workspace.mjs workspace-embed.mjs territory-history.mjs territory-history-ui.mjs territory-scenario.mjs territory-scenario-ui.mjs scenario-map.mjs backtest.mjs bundle.mjs camera-controller.mjs compute-catalog.mjs
compute-ui.mjs experimental/compute.html compute.mjs demography-ui.mjs demography.html
demography.mjs energy-model.mjs energy-ui.mjs energy.html flow-sample.mjs
globe-geo.mjs globe.mjs grid-balance.mjs linked-scenario.mjs rolling-backtest.mjs
scenario-engine.mjs scenario-ui.mjs experimental/scenario.html sensitivity.mjs systems.mjs
temporal.mjs world-graph-ui.mjs experimental/world-graph.html world-graph.mjs
samples/source-inventory.json samples/development.json samples/geology.json samples/sector-energy.json samples/carrier-energy.json samples/material-flow.json samples/industry.json samples/water-reference.json samples/freshwater.json samples/food.json samples/food-balance.json samples/strategy-places.json samples/strategy-terrain.json samples/resource-rents.json samples/usgs-minerals.json samples/cbs-datacenter-annual.json samples/cso-datacenter-selected.json
samples/electricity-integral-minimal.json samples/energy-per-person-minimal.json
samples/urban-internet-minimal.json population-reference.mjs population-map.mjs gdp-reference.mjs
samples/population-reference.json samples/gdp-reference.json samples/real-gdp-reference.json annual-state.mjs real-gdp-reference.mjs ember-yearly.mjs samples/ember-yearly.json wdi-trade.mjs samples/wdi-trade.json eurostat-pairs.mjs electricity-pairs-ui.mjs electricity-pairs.html samples/eurostat-electricity-pairs.json baci-pairs.mjs merchandise-pairs-ui.mjs merchandise-pairs.html samples/baci-pairs-2023.json civil-graph.mjs civil-graph-ui.mjs experimental/civil-graph.html identity-registry.mjs identity-registry-ui.mjs experimental/identity-registry.html samples/identity-registry.json'''.split()
ASSETS = frozenset(['atlas/' + name for name in ATLAS] + [
    'index.html', 'app.js', 'data/ne110.countries.json', 'data/map.json',
    'atlas/experimental/dashboard.html', 'atlas/experimental/civil-graph.html',
    'atlas/experimental/compute.html', 'atlas/experimental/evidence.html',
    'atlas/experimental/identity-registry.html', 'atlas/experimental/scenario.html',
    'atlas/experimental/world-graph.html',
    'data/sources.json', 'vendor/three.module.js', 'vendor/earth.jpg', 'vendor/h3-js.mjs', 'vendor/maplibre/maplibre-gl.js', 'vendor/maplibre/maplibre-gl.css', 'vendor/maplibre/LICENSE.txt',
])
# Exact paths from the pinned browser distribution, never a directory wildcard.
CESIUM_MANIFEST = json.loads((Path(__file__).resolve().parents[1]/'vendor/cesium-assets.json').read_text())['assets']
ASSETS = ASSETS | frozenset(CESIUM_MANIFEST)
TYPES = {'.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
         '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
         '.jpg': 'image/jpeg', '.css': 'text/css; charset=utf-8', '.png':'image/png', '.gif':'image/gif', '.svg':'image/svg+xml', '.wasm':'application/wasm', '.xml':'application/xml'}


def asset(root, name):
    path = root / name
    # Reject symlinks in any path component (including links within the root).
    for component in [path, *path.parents]:
        if component == root:
            break
        if component.is_symlink():
            raise ValueError('symlink is not a permitted asset')
    if not path.is_file() or not path.resolve().is_relative_to(root):
        raise ValueError('missing or unsafe asset')
    return path


def preflight(root):
    root = Path(root).resolve(strict=True)
    for name in sorted(ASSETS):
        asset(root, name)
    return root


def handler(root, advisor=None, series=None, council=None, automation=None, chat=None):
    class AtlasHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path == '/api/council-chat':
                if self.advisor_origin(False):
                    self.advisor_json(200 if chat else 503, chat.history() if chat else {})
                return
            if self.path.startswith('/api/agents/automation?'):
                if not self.advisor_origin(False):
                    return
                if automation is None:
                    self.advisor_json(503, {'error': 'automation_disabled'})
                    return
                try:
                    query = parse_qs(urlsplit(self.path).query, strict_parsing=True, max_num_fields=1)
                    self.advisor_json(200, automation.status(query["code"][0]))
                except (KeyError, ValueError):
                    self.advisor_json(400, {'error': 'invalid_territory'})
                return
            if self.path == '/api/agents':
                if self.advisor_origin(False):
                    if council is None:
                        self.advisor_json(503, {'error': 'agents_disabled'})
                    else:
                        self.advisor_json(200, council.catalog())
                return
            if self.path.startswith('/api/evidence'):
                self.evidence_query()
                return
            if self.path == '/api/advisor/status':
                if not self.advisor_origin(False):
                    return
                self.advisor_json(200, advisor.status() if advisor else {'enabled': False, 'scope': 'packaged_reference'})
                return
            self.serve(True)

        def evidence_query(self):
            if not self.advisor_origin(False):
                return
            if self.headers.get("Sec-Fetch-Site") not in (None, "same-origin", "none"):
                self.advisor_json(403, {"error": "same_origin_required"})
                return
            if series is None:
                self.advisor_json(503, {"error": "reference_data_unavailable"})
                return
            from evidence_context import canonical
            from workbench import catalog, from_query
            path, _, query = self.path.partition("?")
            if path == "/api/evidence/catalog" and not query:
                result = catalog(series)
            elif path == "/api/evidence" and 0 < len(query) <= 1024:
                try:
                    result = from_query(series, query)
                except (ValueError, OverflowError):
                    self.advisor_json(400, {"error": "invalid_query_or_budget"})
                    return
            else:
                self.advisor_json(404, {"error": "unknown_evidence_route"})
                return
            # Emit exactly the bytes measured by the compiler.
            self.send_json(200, canonical(result).encode("utf-8"))

        def advisor_json(self, status, value):
            data = json.dumps(value, ensure_ascii=False, allow_nan=False).encode('utf-8')
            self.send_json(status, data)

        def send_json(self, status, data):
            self.send_response(status)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.end_headers()
            self.wfile.write(data)

        def advisor_origin(self, post):
            host = f'127.0.0.1:{self.server.server_port}'
            if self.headers.get_all('Host') != [host] or (post and (
                    self.headers.get_all('Origin') != ['http://' + host] or
                    self.headers.get('X-Civilization-Advisor') != '1' or
                    self.headers.get('Sec-Fetch-Site', 'same-origin') != 'same-origin')):
                self.advisor_json(403, {'error': 'same_origin_required'})
                return False
            return True

        def do_POST(self):
            chat_request = self.path == '/api/council-chat'
            control = self.path == '/api/agents/automation'
            agent_request = control or self.path == '/api/agents'
            if not chat_request and not agent_request and self.path != '/api/advisor/ask':
                self.send_error(501)
                return
            if not self.advisor_origin(True):
                return
            if (chat if chat_request else council if agent_request else advisor) is None:
                self.advisor_json(503, {'error': 'advisor_disabled'})
                return
            lengths = self.headers.get_all('Content-Length') or []
            if (self.headers.get_content_type() != 'application/json' or
                    self.headers.get('Transfer-Encoding') is not None or len(lengths) != 1 or
                    not lengths[0].isascii() or not lengths[0].isdecimal() or
                    len(lengths[0]) > 5 or not 1 <= int(lengths[0]) <= 16384):
                self.advisor_json(400, {'error': 'invalid_request'})
                return
            self.connection.settimeout(5)
            try:
                from intelligence_advisor import strict_json
                raw = self.rfile.read(int(lengths[0]))
                if len(raw) != int(lengths[0]):
                    raise ValueError()
                data = strict_json(raw)
            except (ValueError, OSError):
                self.advisor_json(400, {'error': 'invalid_request'})
                return
            try:
                if chat_request:
                    status, result = 200, chat.send(data)
                elif control:
                    if automation is None:
                        self.advisor_json(503, {'error': 'automation_disabled'})
                        return
                    status, result = 200, automation.control(data)
                elif agent_request:
                    status, result = 200, council.act(data)
                    if automation and data['action'] == 'read':
                        result['research'] = automation.reports(data['code'])

                else:
                    status, result = advisor.ask(data)
            except ValueError:
                status, result = 400, {'error': 'invalid_request'}
            except BlockingIOError:
                status, result = 429, {'error': 'busy'}
            except OSError:
                status, result = 503, {'error': 'model_unavailable'}
            except Exception:
                status, result = 500, {'error': 'advisor_internal_error'}
            self.advisor_json(status, result)

        def do_HEAD(self):
            self.serve(False)

        def serve(self, body):
            # Reject absolute targets, encoded paths and dot segments by exact matching.
            # Host check also blocks ordinary cross-origin DNS rebinding to loopback.
            expected = {'127.0.0.1', f'127.0.0.1:{self.server.server_port}'}
            if self.headers.get('Host') not in expected:
                self.send_error(403, 'Loopback Host required')
                return
            if not self.path.startswith('/') or self.path.startswith('//'):
                self.send_error(404)
                return
            path = urlsplit(self.path).path
            if path in ('/', '/atlas'):
                # Relative module URLs must resolve below /atlas/.
                self.send_response(308)
                self.send_header('Location', '/atlas/')
                self.send_header('Content-Length', '0')
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                return
            if path == '/atlas/':
                path = '/atlas/index.html'
            name = path[1:]
            if name not in ASSETS:
                self.send_error(404)
                return
            try:
                file = asset(root, name)
                with file.open('rb') as stream:
                    data = stream.read(32 * 1024 * 1024 + 1)
                if len(data) > 32 * 1024 * 1024:
                    raise ValueError('asset too large')
            except (OSError, ValueError):
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header('Content-Type', TYPES[file.suffix])
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.end_headers()
            if body:
                self.wfile.write(data)

    return AtlasHandler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8123)
    parser.add_argument('--autonomous', action='store_true', help='enable the queue on first run')
    parser.add_argument('--open-agents', action='store_true', help='open the local council')
    parser.add_argument('--open-evidence', action='store_true', help='open the local evidence workbench')
    parser.add_argument('--check', action='store_true', help='validate all allowlisted files without starting a server')
    args = parser.parse_args()
    root = preflight(Path(__file__).resolve().parents[1])
    if args.check:
        print(f'Asset preflight passed: {len(ASSETS)} files')
        return
    sys.path.insert(0, str(root / 'core'))
    from intelligence_service import configured_service
    try:
        advisor = configured_service()
    except (ValueError, OSError) as exc:
        parser.error('Invalid advisor configuration; check required settings and private ledger path.')
    from reference_series import ReferenceSeries
    try:
        series = ReferenceSeries()
    except (OSError, ValueError) as exc:
        print(f'Evidence unavailable: {exc}', file=sys.stderr)
        series = None
    from country_agents import Council
    council = automation = chat = None
    if series:
        state = root / '.civilization'
        state.mkdir(mode=0o700, exist_ok=True)
        if state.is_symlink() or (state / 'agents.sqlite3').is_symlink():
            parser.error('Agent journal must be local to this project')
        council = Council(series, state / 'agents.sqlite3')
        council.initialize()
        from council_worker import Automation
        automation = Automation(council, args.autonomous)
        council.meter = automation.clients
        from council_chat import CouncilChat
        chat = CouncilChat(council, automation)

    with ThreadingHTTPServer(('127.0.0.1', args.port), handler(root, advisor, series, council, automation, chat)) as server:
        if chat:
            chat.start()
        if automation:
            automation.start()
        agents_url = f'http://127.0.0.1:{server.server_port}/atlas/agents.html'
        if council:
            print(f'Country agents: {agents_url}', flush=True)
        evidence_url = f'http://127.0.0.1:{server.server_port}/atlas/evidence.html'
        if series:
            print(f'Evidence: {evidence_url}', flush=True)
        if (args.open_agents or args.open_evidence) and series:
            import webbrowser
            webbrowser.open(agents_url if args.open_agents else evidence_url)
        print(f'Private atlas: http://127.0.0.1:{server.server_port}/atlas/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
