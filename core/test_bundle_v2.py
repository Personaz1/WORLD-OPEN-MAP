import gzip
import json
from pathlib import Path
import tempfile
import unittest
from bundle_v2 import V1, V2, LAYERS, canonical, digest, inspect, migrate


def fixture(root, crosswalk=None, mtime=0):
    root.mkdir()
    layers, bodies = {}, {}
    for key, ext in LAYERS.items():
        doc = {'type':'FeatureCollection','features':[]} if ext == 'geojson' else {'records':[]}
        raw = canonical(doc)
        gz = gzip.compress(raw, mtime=mtime)
        filename = f'{key}.{ext}'
        layers[key] = {'sha256':digest(raw),'gzip_sha256':digest(gz),'bytes':len(raw),
                       'gzip_bytes':len(gz),'records':0}
        bodies[filename], bodies[filename+'.gz'] = raw, gz
    identity = digest(canonical({k:v['sha256'] for k,v in layers.items()})+b'\n')[:22]
    prefix = f'snapshots/{identity}/'
    target = root / prefix
    target.mkdir(parents=True)
    for key, ext in LAYERS.items():
        layers[key].update(path=prefix+f'{key}.{ext}', gzip_path=prefix+f'{key}.{ext}.gz')
    for filename, body in bodies.items():
        (target/filename).write_bytes(body)
    xref=canonical(crosswalk if crosswalk is not None else {})
    (target/'crosswalk.json').write_bytes(xref)
    manifest={'format':V1,'snapshot':identity,'layers':layers,'not_public_install':True,
              'crosswalk':{'sha256':digest(xref),'path':prefix+'crosswalk.json'}}
    (root/'manifest.json').write_bytes(canonical(manifest))
    return manifest


class BundleTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(); self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name); self.src=self.root/'v1'; self.out=self.root/'v2'
        self.m=fixture(self.src)

    def write(self):
        (self.src/'manifest.json').write_bytes(canonical(self.m))

    def test_roundtrip(self):
        before=(self.src/'manifest.json').read_bytes()
        identity=migrate(self.src,self.out)
        m,art,desc,v2=inspect(self.out)
        self.assertEqual((m['format'],m['snapshot'],v2),(V2,identity,identity))
        self.assertTrue(m['not_public_install'])
        self.assertEqual(art,inspect(self.src)[1])
        self.assertEqual((self.src/'manifest.json').read_bytes(),before)
        self.assertEqual(len(identity),64)

    def test_crosswalk_changes_identity(self):
        other=self.root/'other'; fixture(other,{'revision':2})
        a,_,_,x=inspect(self.src); b,_,_,y=inspect(other)
        self.assertEqual(a['snapshot'],b['snapshot']); self.assertNotEqual(x,y)

    def test_gzip_changes_identity(self):
        other=self.root/'other'; fixture(other,mtime=1)
        self.assertNotEqual(inspect(self.src)[3],inspect(other)[3])

    def test_corruption(self):
        (self.src/self.m['layers']['energy']['path']).write_bytes(b'{}')
        with self.assertRaises(ValueError): migrate(self.src,self.out)
        self.assertFalse(self.out.exists())

    def test_gzip_mismatch_even_with_valid_hash(self):
        entry=self.m['layers']['energy']; wrong=gzip.compress(b'{}',mtime=0)
        (self.src/entry['gzip_path']).write_bytes(wrong)
        entry.update(gzip_sha256=digest(wrong),gzip_bytes=len(wrong)); self.write()
        with self.assertRaisesRegex(ValueError,'gzip/plain mismatch'): inspect(self.src)

    def test_no_overwrite(self):
        migrate(self.src,self.out)
        with self.assertRaises(FileExistsError): migrate(self.src,self.out)
        inspect(self.out)

    def test_path_escape(self):
        self.m['crosswalk']['path']='../secret.json'; self.write()
        with self.assertRaisesRegex(ValueError,'unexpected artifact path'): inspect(self.src)

    def test_descriptor_tamper(self):
        migrate(self.src,self.out); p=self.out/'manifest.json'; m=json.loads(p.read_bytes())
        m['content_descriptor']['crosswalk_sha256']='a'*64; p.write_bytes(canonical(m))
        with self.assertRaisesRegex(ValueError,'content descriptor mismatch'): inspect(self.out)

    def test_public_marker_rejected(self):
        self.m['not_public_install']=False; self.write()
        with self.assertRaises(ValueError): inspect(self.src)

    def test_destination_inside_input_rejected(self):
        with self.assertRaises(ValueError): migrate(self.src,self.src/'nested')


if __name__=='__main__': unittest.main()
