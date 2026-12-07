"""Loopback-only, explicit-asset server for the private Civilization OS atlas."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

# No directory listing, wildcard directory rules, or arbitrary local file reads.
ATLAS = '''index.html atlas.js advisor-panel.mjs workspace.mjs workspace-embed.mjs territory-history.mjs territory-history-ui.mjs territory-scenario.mjs territory-scenario-ui.mjs scenario-map.mjs backtest.mjs bundle.mjs camera-controller.mjs compute-catalog.mjs
compute-ui.mjs compute.html compute.mjs demography-ui.mjs demography.html
demography.mjs energy-model.mjs energy-ui.mjs energy.html flow-sample.mjs
globe-geo.mjs globe.mjs grid-balance.mjs linked-scenario.mjs rolling-backtest.mjs
scenario-engine.mjs scenario-ui.mjs scenario.html sensitivity.mjs systems.mjs
temporal.mjs world-graph-ui.mjs world-graph.html world-graph.mjs
samples/cbs-datacenter-annual.json samples/cso-datacenter-selected.json
samples/electricity-integral-minimal.json samples/energy-per-person-minimal.json
samples/urban-internet-minimal.json population-reference.mjs population-map.mjs gdp-reference.mjs
samples/population-reference.json samples/gdp-reference.json samples/real-gdp-reference.json annual-state.mjs real-gdp-reference.mjs ember-yearly.mjs samples/ember-yearly.json wdi-trade.mjs samples/wdi-trade.json eurostat-pairs.mjs electricity-pairs-ui.mjs electricity-pairs.html samples/eurostat-electricity-pairs.json baci-pairs.mjs merchandise-pairs-ui.mjs merchandise-pairs.html samples/baci-pairs-2023.json civil-graph.mjs civil-graph-ui.mjs civil-graph.html identity-registry.mjs identity-registry-ui.mjs identity-registry.html samples/identity-registry.json'''.split()
ASSETS = frozenset(['atlas/' + name for name in ATLAS] + [
    'index.html', 'app.js', 'data/ne110.countries.json', 'data/map.json',
    'data/sources.json', 'vendor/three.module.js', 'vendor/earth.jpg',
])
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
         '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
         '.jpg': 'image/jpeg'}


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


def handler(root):
    class AtlasHandler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.serve(True)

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
    parser.add_argument('--check', action='store_true', help='validate all allowlisted files without starting a server')
    args = parser.parse_args()
    root = preflight(Path(__file__).resolve().parents[1])
    if args.check:
        print(f'Asset preflight passed: {len(ASSETS)} files')
        return
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler(root)) as server:
        print(f'Private atlas: http://127.0.0.1:{server.server_port}/atlas/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
