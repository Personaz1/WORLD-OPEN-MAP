"""Normalize pinned Eurostat annual electricity reports into directed statistical pairs."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from itertools import product

PINS = {
 'nrg_ti_eh': 'f08ad8ba77ff4208d89fef04f43c03942061750ee78517bf31b74a4efe1c9328',
 'nrg_te_eh': '40d31ff6065b3c5323b0d3025c992162756cd954f0c28493ce114216e1bdb1c1',
}
# Fixed EU27 selection, not a reconstruction of historical EU membership.
CODES = sorted('BE BG CZ DK DE EE IE EL ES FR HR IT CY LV LT LU HU MT NL AT PL PT RO SI SK FI SE'.split())
YEARS = list(range(2010, 2025))
UPDATED = '2026-10-22T23:00:00+0200'
DIMENSIONS = ['freq','siec','partner','unit','geo','time']


def read_report(path, ds):
    with Path(path).open('rb') as f:
        raw = f.read(12*1024*1024+1)
    if len(raw)>12*1024*1024 or hashlib.sha256(raw).hexdigest()!=PINS[ds]:
        raise ValueError('unexpected source bytes')
    d=json.loads(raw,parse_constant=lambda v: (_ for _ in ()).throw(ValueError(v)))
    if d['id']!=DIMENSIONS or d['size']!=[1,1,167,1,43,15] or d['updated']!=UPDATED or d.get('status',{}):
        raise ValueError('unexpected pinned envelope or status')
    dims={}
    for k,n in zip(d['id'],d['size']):
        index=d['dimension'][k]['category']['index']
        if len(index)!=n or set(index.values())!=set(range(n)):
            raise ValueError('invalid category index')
        dims[k]={i:c for c,i in index.items()}
    if dims['freq']!={0:'A'} or dims['siec']!={0:'E7000'} or dims['unit']!={0:'GWH'} or list(dims['time'].values())!=list(map(str,YEARS)):
        raise ValueError('unexpected metric semantics')
    labels=d['dimension']['geo']['category']['label']
    if any(c not in labels for c in CODES):
        raise ValueError('missing selected label')
    result={}
    for key,v in d['value'].items():
        idx=int(key)
        if idx<0 or str(idx)!=key:
            raise ValueError('invalid index')
        coords={}
        for k,n in reversed(list(zip(d['id'],d['size']))):
            idx,j=divmod(idx,n);coords[k]=dims[k][j]
        if idx:
            raise ValueError('index outside cube')
        a,b,y=coords['geo'],coords['partner'],int(coords['time'])
        if a not in CODES or b not in CODES or a==b:
            continue
        if type(v) not in (int,float) or not math.isfinite(v) or v<0:
            raise ValueError('invalid flow value')
        # Import reporter receives from partner; export reporter sends to partner.
        edge=(b,a,y) if ds=='nrg_ti_eh' else (a,b,y)
        if edge in result:
            raise ValueError('duplicate direction')
        result[edge]=v
    return result,{c:labels[c] for c in CODES}


def normalize(directory):
    imp,labels=read_report(Path(directory)/'nrg_ti_eh.json','nrg_ti_eh')
    exp,other=read_report(Path(directory)/'nrg_te_eh.json','nrg_te_eh')
    if labels!=other:
        raise ValueError('inconsistent labels')
    keys=[(a,b,y) for a,b,y in product(CODES,CODES,YEARS) if a!=b]
    if set(imp)!=set(keys) or set(exp)!=set(keys):
        raise ValueError('unexpected selected coverage in pinned source')
    pairs=[[a,b,y,exp.get((a,b,y)),imp.get((a,b,y))] for a,b,y in keys]
    return dict(schema='civilization_os_eurostat_electricity_pairs_v1',first=2010,last=2024,unit='GWh',
      area_scope='fixed_EU27_selection',commodity='E7000',frequency='A',source_sha256=PINS,
      source_updated=UPDATED,retrieved_date='2026-12-07',
      source_urls={ds:f'https://ec.europa.eu/eurostat/databrowser/view/{ds}/default/table' for ds in PINS},
      source_api_urls={ds:f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{ds}?lang=EN&freq=A&siec=E7000&unit=GWH&sinceTimePeriod=2010&untilTimePeriod=2024' for ds in PINS},
      methodology_url='https://ec.europa.eu/eurostat/cache/metadata/en/nrg_ti_oil_esms.htm',
      reuse_url='https://ec.europa.eu/eurostat/help/copyright-notice',attribution='Eurostat, nrg_ti_eh and nrg_te_eh, accessed 2026-12-07.',
      disclaimer='Modified and paired by Civilization OS. Eurostat is not responsible for the modifications. Private research build; no public release approval.',
      notes='Fixed EU27 reporting and partner selection for every year, not historical membership. Both perspectives for one directed annual physical border-crossing statistical flow retained separately; includes transit. Not a physical route, line capacity, or reconciled flow. No addition or averaging of mirror reports. Explicit zeros retained. Nonselected partners and aggregates omitted.',
      codes=labels,row_fields=['from','to','year','exporter_report_gwh','importer_report_gwh'],row_count=len(pairs),observation_count=len(exp)+len(imp),rows=pairs)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('directory');p.add_argument('output');a=p.parse_args()
    d=normalize(a.directory);raw=(json.dumps(d,ensure_ascii=True,allow_nan=False,separators=(',',':'))+'\n').encode()
    Path(a.output).write_bytes(raw)
    print('rows',d['row_count'],'numeric',d['observation_count'],'bytes',len(raw),'sha256',hashlib.sha256(raw).hexdigest())
    active=[r for r in d['rows'] if r[3]>0 or r[4]>0]
    print('active directed pair-years',len(active),'disagree',sum(r[3]!=r[4] for r in d['rows']))
    print('2024 active',sum(r[2]==2024 for r in active),'Spain',[(r) for r in active if r[2]==2024 and 'ES' in r[:2]])
