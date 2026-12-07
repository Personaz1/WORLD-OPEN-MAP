"""Normalize two pinned World Bank national-accounts trade API responses."""
import argparse
import hashlib
import json
import math
from pathlib import Path

PINS = {
 'NE.EXP.GNFS.CD': ('df731383b87afb6e879d0ec4813cb05eaf856159310b4905ef5d6f4102095958',11443,'Exports of goods and services (current US$)'),
 'NE.IMP.GNFS.CD': ('b7644f33df42a150b31f7ad5759670db76d84c1dff2e33d6beb4979fea1e9012',11495,'Imports of goods and services (current US$)')
}
ROSTER='979c4ee832e2c0503f8e6d2769e1f6700e44c511'

def read(path,digest,git=False):
    with Path(path).open('rb') as f:
        raw=f.read(8*1024*1024+1)
    if len(raw)>8*1024*1024:
        raise ValueError('input too large')
    actual=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest() if git else hashlib.sha256(raw).hexdigest()
    if actual!=digest:
        raise ValueError('input digest mismatch')
    return json.loads(raw,parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))

def normalize(directory,roster_path):
    roster=read(roster_path,ROSTER,True)['publisher_roster']['entries']
    aliases={e['publisher_code_2']:c for c,e in roster.items()}
    if len(roster)!=266 or len(aliases)!=266:
        raise ValueError('invalid roster')
    output={}
    for i,(ind,(digest,expected,label)) in enumerate(PINS.items()):
        meta,rows=read(Path(directory)/(ind+'.json'),digest)
        if (meta['page'],meta['pages'],meta['total'],meta['sourceid'],meta['lastupdated'])!=(1,1,17556,'2','2026-11-11') or len(rows)!=17556:
            raise ValueError('unexpected source envelope')
        seen=set();count=0
        for r in rows:
            c=r['countryiso3code'] or aliases.get(r['country']['id'])
            y=int(r['date']);v=r['value']
            if c not in roster or roster[c]['publisher_code_2']!=r['country']['id'] or r['indicator']!={'id':ind,'value':label} or r['unit']!='' or r['obs_status']!='' or not 1960<=y<=2025 or (c,y) in seen:
                raise ValueError('invalid source observation')
            if v is not None and (type(v) not in (int,float) or not math.isfinite(v) or v<0):
                raise ValueError('invalid value')
            seen.add((c,y));count+=v is not None
            e=output.setdefault(c,dict(code=c,code2=r['country']['id'],name=r['country']['value'],kind=roster[c]['kind'],exports=[None]*66,imports=[None]*66))
            if e['name']!=r['country']['value']:
                raise ValueError('inconsistent label')
            e['exports' if i==0 else 'imports'][y-1960]=v
        if count!=expected or len(seen)!=266*66 or set(c for c,y in seen)!=set(roster):
            raise ValueError('unexpected coverage')
    return dict(schema='civilization_os_wdi_trade_v1',first=1960,last=2025,source_id='2',
      unit='current_USD',indicators=list(PINS),source_sha256={k:v[0] for k,v in PINS.items()},
      source_urls={k:f'https://api.worldbank.org/v2/country/all/indicator/{k}?format=json&source=2&date=1960:2025&per_page=20000&page=1' for k in PINS},
      classification_git_blob=ROSTER,retrieved_date='2026-12-07',last_updated_as_reported='2026-11-11',
      obs_status_encoding='all_source_flags_blank',row_count=35112,observation_count=22938,
      attribution='World Bank, World Development Indicators, exports and imports of goods and services (current US$); national statistical organizations and central banks, OECD National Accounts and World Bank staff estimates.',
      license_url='https://creativecommons.org/licenses/by/4.0/',
      terms_url='https://www.worldbank.org/ext/en/legal/terms-conditions/datasets',
      notes='National accounts, nominal current US dollars, not bilateral merchandise flows. Explicit provider nulls retained. All source observation-status flags blank, encoded once. Publisher aggregates overlap; world exports and imports need not agree. Trade balance is exports minus imports, not current account.',
      series=[output[c] for c in sorted(output)])

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory');p.add_argument('roster');p.add_argument('output')
    a=p.parse_args();d=normalize(a.directory,a.roster)
    b=(json.dumps(d,ensure_ascii=True,allow_nan=False,separators=(',',':'))+'\n').encode()
    Path(a.output).write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest(),d['observation_count'])
