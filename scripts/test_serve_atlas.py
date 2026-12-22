import http.client
from http.server import ThreadingHTTPServer
from pathlib import Path
import tempfile
import threading
import unittest
from serve_atlas import ASSETS, handler, preflight


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        for name in ASSETS:
            p = self.root / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(name)
        (self.root / '.env').write_text('private')
        (self.root / 'atlas' / 'private.json').write_text('private')
        self.server = ThreadingHTTPServer(('127.0.0.1', 0), handler(self.root))
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.close_server)

    def close_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def request(self, path, method='GET', headers=None):
        c = http.client.HTTPConnection('127.0.0.1', self.server.server_port, timeout=3)
        try:
            c.request(method, path, headers=headers or {})
            r = c.getresponse()
            return r.status, dict(r.getheaders()), r.read()
        finally:
            c.close()

    def test_preflight(self):
        self.assertEqual(preflight(self.root), self.root)
        (self.root / 'atlas/atlas.js').unlink()
        with self.assertRaises(ValueError):
            preflight(self.root)

    def test_default_routes(self):
        for path in ('/', '/atlas'):
            for method in ('GET', 'HEAD'):
                status, headers, body = self.request(path, method)
                self.assertEqual(status, 308)
                self.assertEqual(headers['Location'], '/atlas/')
                self.assertEqual(body, b'')
        self.assertEqual(self.request('/atlas/')[2], b'atlas/index.html')
        self.assertEqual(self.request('/index.html')[2], b'index.html')

    def test_relative_module_after_redirect(self):
        from urllib.parse import urljoin
        status, headers, _ = self.request('/atlas')
        self.assertEqual(status, 308)
        module = urljoin(headers['Location'], 'atlas.js')
        self.assertEqual(module, '/atlas/atlas.js')
        self.assertEqual(self.request(module)[2], b'atlas/atlas.js')

    def test_all_assets_and_mime(self):
        for name in ASSETS:
            status, headers, body = self.request('/' + name)
            self.assertEqual(status, 200, name)
            self.assertEqual(body, name.encode())
            self.assertEqual(headers['X-Content-Type-Options'], 'nosniff')
        self.assertIn('text/javascript', self.request('/atlas/compute.mjs')[1]['Content-Type'])
        self.assertEqual(self.request('/vendor/earth.jpg?v=3')[2], b'vendor/earth.jpg')

    def test_no_private_files_or_listing(self):
        for path in ('/.env', '/.git/config', '/atlas/private.json', '/core/', '/atlas/samples/', '/data/', '/research/dot/STATUS.md', '/atlas/../.env', '/%2eenv', '/atlas/%61tlas.js'):
            self.assertEqual(self.request(path)[0], 404, path)

    def test_symlink_rejected(self):
        p = self.root / 'atlas/atlas.js'
        p.unlink()
        p.symlink_to(self.root / '.env')
        self.assertEqual(self.request('/atlas/atlas.js')[0], 404)
        with self.assertRaises(ValueError):
            preflight(self.root)

    def test_head(self):
        status, headers, body = self.request('/atlas/index.html', 'HEAD')
        self.assertEqual(status, 200)
        self.assertEqual(int(headers['Content-Length']), len(b'atlas/index.html'))
        self.assertEqual(body, b'')

    def test_host_rejected(self):
        self.assertEqual(self.request('/atlas/', headers={'Host': 'example.invalid'})[0], 403)

    def test_write_method_rejected(self):
        self.assertEqual(self.request('/atlas/', 'POST')[0], 501)


if __name__ == '__main__':
    unittest.main()
