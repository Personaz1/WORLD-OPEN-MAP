"""Normalize the pinned USGS 2005-1294 geological reference archive (metadata currentness 2009)."""
import argparse
import collections
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import zipfile

PIN="76456294a5d96b90f49ce88371e0be3ee8ab03ff6afcaa3c2de53d962a369685"
SOURCE="https://mrdata.usgs.gov/major-deposits/"
MIRROR="https://www.datacommons.psu.edu/download/canary/canary-downloads/other-minerals/mineral-resource-online-spatial-data-usgs/mineral-resource-occurrences/major-mineral-deposits-of-the-world/ofr20051294-csv.zip"
FIELDS=['gid','dep_name','country','state','latitude','longitude','commodity','dep_type','type_detail','model_code','model_name','metallic','citation']
def build(path):
    raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=PIN: raise ValueError("Source pin mismatch")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        def rows(name,fields):
            r=csv.DictReader(io.StringIO(z.read('ofr20051294/'+name+'.csv').decode('utf-8-sig')))
            if r.fieldnames!=fields: raise ValueError("Source schema mismatch "+name)
            return list(r)
        d=rows('deposit',FIELDS)
        c=rows('commodity',['gid','value'])
        r=rows('ref',['reference','onlink'])
        l=rows('reflink',['citation','ref_id'])
        meta=z.read('ofr20051294/ofr-2005-1294.met')
    if (len(d),len(c),len(r),len(l))!=(3168,5001,961,381): raise ValueError("Source counts")
    ids={x['gid'] for x in d}
    refs={x['reference']:x['onlink'] for x in r}
    codes=collections.defaultdict(list);links=collections.defaultdict(list)
    for x in c:
        if x['gid'] not in ids or not x['value'] or x['value'] in codes[x['gid']]:raise ValueError("Invalid commodity relation")
        codes[x['gid']].append(x['value'])
    for x in l:
        if x['ref_id'] not in refs:raise ValueError("Invalid citation link")
        links[x['citation']].append(x['ref_id'])
    out=[]
    for x in d:
        if not x['dep_name'] or not codes[x['gid']]:raise ValueError("Incomplete deposit")
        a,b=x['longitude'],x['latitude']
        if bool(a)!=bool(b):raise ValueError("Partial coordinate")
        xy=[float(a),float(b)] if a else None
        if xy and (not all(math.isfinite(v) for v in xy) or not -180<=xy[0]<=180 or not -90<=xy[1]<=90):raise ValueError("Invalid coordinate")
        out.append([x['gid'],x['dep_name'],x['country'],x['state'],xy,x['commodity'],codes[x['gid']],x['dep_type'],x['type_detail'],x['model_code'],x['model_name'],x['metallic'],x['citation'],links[x['citation']]])
    assert len(ids)==3168 and sum(x[4] is None for x in out)==7 and len({v for x in out for v in x[6]})==120
    return {'schema':'civilization_os_geology_v1','publisher':'USGS','title':'Major mineral deposits of the world','report':'OFR 2005-1294','metadata_currentness_year':2009,'source_url':SOURCE,'mirror_url':MIRROR,'source_sha256':PIN,'metadata_sha256':hashlib.sha256(meta).hexdigest(),'license_scope':'Source metadata: access constraints none; use constraints none. Preserve USGS attribution and citations.','scope':'Historical geological compilation, no updates planned. Approximate locations may differ by one or a few kilometers; completeness and selection vary by region. Not a current mine inventory, extraction quantity or reserve estimate.','fields':['gid','name','country','state','coordinates','commodity_label','commodity_codes','deposit_type','type_detail','model_code','model_name','metallic','citation','reference_ids'],'references':refs,'records':out}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    a.output.write_text(json.dumps(build(a.source),ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n',encoding='utf-8')
    b=a.output.read_bytes();print(len(b),hashlib.sha256(b).hexdigest())
