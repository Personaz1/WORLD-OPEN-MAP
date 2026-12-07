"""Generate review-only identity candidates from exact pinned source catalogs."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

PINS={
 'crosswalk':'35ebb6eb58c9a8cb0d3b3fad6aa9dee2d7a05fba',
 'roster':'979c4ee832e2c0503f8e6d2769e1f6700e44c511',
 'baci':'2194be5d9668278f86059c32f39b5e638ffec6b9',
 'eurostat':'22e5d88958f1ad1125a7c5704cc8cfbb807b15da',
 'ember':'7f084ae038a4e02fe74bf8ee1e49d34dd2437ea0',
}
HOLDS={'FRA':'ne:1159320637','NOR':'ne:1159321109','XKX':'ne:1159321007'}
HOLD2={'FR':'FRA','NO':'NOR','XK':'XKX'}

def read(path,key):
    b=Path(path).read_bytes()
    if hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()!=PINS[key]:
        raise ValueError('unexpected source pin '+key)
    return json.loads(b)

def build(paths):
    d={k:read(v,k) for k,v in paths.items()}
    cross=d['crosswalk'];ref=cross['geometry_versions']['reference']
    anchors={}
    for e in cross['candidate_reference_entities']:
        a=e['target_id']
        if a in anchors: raise ValueError('duplicate geometry anchor')
        anchors[a]={'label':e['publisher_admin_name'],'kind':e['target_kind'],'iso2':e['iso2'],'iso3':e['iso3']}
    nodes={}
    def add(ns,code,label,kind,iso2=None,iso3=None):
        id=ns+':'+code
        if id in nodes:raise ValueError('duplicate source identity')
        nodes[id]={'id':id,'namespace':ns,'code':code,'label':label,'kind':kind,'iso2':iso2,'iso3':iso3}
    for c,e in d['roster']['publisher_roster']['entries'].items():
        add('wdi',c,e['publisher_country_label'],e['kind'],e['publisher_code_2'],c)
    for c,e in d['baci']['codes'].items():add('baci',c,e['name'],'statistical_area',e['iso2'],e['iso3'])
    for c,label in d['eurostat']['codes'].items():add('eurostat',c,label,'reporting_area',c)
    for e in d['ember']['areas']:
        add('ember',e['code'] or e['name'],e['name'],'publisher_economy' if e['kind']=='Country or economy' else 'publisher_aggregate',iso3=e['code'])
    # Duplicate hints in one publisher namespace are never resolved by labels.
    duplicates=Counter((n['namespace'],f,n[f]) for n in nodes.values() if n['kind']!='publisher_aggregate' for f in ('iso2','iso3') if n[f])
    dot={m['source_code']:m for m in cross['mappings'] if m['namespace']=='ember_yearly_area_iso3_field'}
    links=[]
    for id,n in sorted(nodes.items()):
        candidates=set();status='unresolved';reason='No unique strict reference field match';method='strict_reference_fields'
        a2,a3=n['iso2'],n['iso3'];hold=a3 if a3 in HOLDS else HOLD2.get(a2)
        if n['kind']=='publisher_aggregate':
            status='aggregate';reason='Publisher aggregate; no polygon assignment'
        elif hold:
            status='scope_mismatch';candidates={HOLDS[hold]};reason='Existing Dot footprint review hold; no automatic equivalence'
        elif n['namespace']=='ember':
            method='dot_energy_crosswalk'
            m=dot.get(n['code'])
            if m:
                candidates=set(m['candidate_target_ids'])
                status={'exact':'candidate','scope_mismatch':'scope_mismatch','ambiguous':'ambiguous','unresolved':'unresolved'}[m['match_status']]
                reason=m['rationale']
            else:reason='No mapping in pinned Dot energy pilot'
        else:
            fields=[(f,n[f]) for f in ('iso2','iso3') if isinstance(n[f],str) and re.fullmatch('[A-Z]{'+str(2 if f=='iso2' else 3)+'}',n[f])]
            matches=[{k for k,a in anchors.items() if a[f]==v} for f,v in fields]
            candidates=set().union(*matches) if matches else set()
            if any(duplicates[(n['namespace'],f,v)]>1 for f,v in fields):
                status='ambiguous';reason='Duplicate publisher code hint within namespace'
            elif len(candidates)>1:
                status='ambiguous';reason='Nonunique or conflicting strict code hints'
            elif len(candidates)==1 and matches and all(x==candidates for x in matches):
                status='candidate';reason='Unique literal reference field match; footprint and historical validity unverified'
            elif candidates:
                reason='Only some supplied strict fields match; held for review'
        if not candidates<=anchors.keys():raise ValueError('unknown candidate anchor')
        links.append({'node':id,'status':status,'candidates':sorted(candidates),'method':method,'reason':reason,'valid_from':None,'valid_to':None,'join_allowed':False})
    return {'schema':'civilization_os_identity_registry_v1','version':'2026-12-07.1','source_git_blobs':PINS,'dot_commit':'8f27cd54c1abfc88f759e76dd22d65c414aea7ec','reference_geometry':ref['version_id'],'validity_semantics':'unknown_not_unbounded','policy':'review_only_no_identity_merge','anchors':anchors,'nodes':list(nodes.values()),'links':links}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in PINS:p.add_argument('--'+k,required=True)
    p.add_argument('--output',required=True);a=vars(p.parse_args());out=a.pop('output')
    d=build(a);b=(json.dumps(d,ensure_ascii=True,allow_nan=False,separators=(',',':'),sort_keys=True)+'\n').encode()
    Path(out).write_bytes(b)
    print('nodes',len(d['nodes']),'anchors',len(d['anchors']),'statuses',dict(Counter(x['status'] for x in d['links'])),'bytes',len(b),'sha256',hashlib.sha256(b).hexdigest())
    print('sample',[(x['node'],x['status'],x['candidates']) for x in d['links'] if x['node'] in ['eurostat:ES','baci:724','wdi:ESP','ember:ESP','eurostat:EL','baci:251','wdi:FRA']])
