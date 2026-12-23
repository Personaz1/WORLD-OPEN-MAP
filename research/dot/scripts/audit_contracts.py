"""Offline publication-structure checks for the research snapshot."""
import json,re
from pathlib import Path
P=Path(__file__).resolve().parents[1]
def read(p):return json.loads(p.read_text(encoding="utf-8"))
IDX=read(P/'connectors/index.json')
required={'id','rank','dataset_title','provider','theme','data','source_urls','endpoints','formats','authentication','free_quota','refresh','coverage','volume','licensing_and_redistribution','keys','normalization','limitations','verification','publisher_group'}
rows=IDX["sources"]; contracts=list((P/'connectors/contracts').glob('*.json'))
assert len(rows)==len(contracts)==100
assert len({r["id"] for r in rows})==100
assert [r['rank'] for r in rows]==list(range(1,101))
assert sum(r['provider']=='Eurostat' for r in rows)<=10
for row in rows:
    file=(P/'connectors'/row['path']).resolve()
    assert file.is_relative_to(P/'connectors/contracts')
    c=read(file)
    assert c['id']==row['id'] and required<=c.keys()
    assert c['verification']['success'] and c['verification']['kind']==row['verification']
    assert c['free_quota']['allow_paid_fallback'] is False
    for ep in c['endpoints']:
        assert ep['url'].startswith('https://')
        assert not re.search(r'[?&](sig|access_token|api_key|subscription-key|token)=',ep['url'],re.I)
    if 'sample_path' in c:
        f=(file.parent/c['sample_path']).resolve()
        assert f.is_relative_to(P/'connectors/samples')
        s=read(f)
        assert s['source_id']==c['id'] and s['sample_type'].startswith('live response')
        assert set(s['data']) and len(json.dumps(s['data']))<1024
print('100 unique verified contracts; allow-paid-fallback off; fixtures checked')
