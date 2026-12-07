"""Aggregate one exact CEPII BACI annual CSV into directional merchandise totals."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import math

CSV_SHA='33369651455b1843a6231dddc27c66e952c4ae63821596cb906c276807a225c4'
CODES_SHA='c6892f28bea23d689b29b074d299cea7f5196c708b03026fbe419fa4ecb4e820'
SOURCE='https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip'

def digest(path):
    with open(path,'rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def dollars(text):
    # Convert thousand USD to integer USD only within floating-point noise.
    # The source contains strings such as 636.4639999999999.
    value=float(text)*1000
    if not math.isfinite(value) or value<0 or value>2**53-1:
        raise ValueError('invalid source value')
    rounded=round(value)
    if abs(value-rounded)>max(1e-7,4*math.ulp(value)):
        raise ValueError('unexpected fractional USD precision: '+text)
    return rounded


def normalize(csv_path,codes_path):
    if digest(csv_path)!=CSV_SHA or digest(codes_path)!=CODES_SHA:
        raise ValueError('unexpected source hash')
    codes={}
    with open(codes_path,encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            c=r['country_code']
            if not c.isdigit() or c in codes or not r['country_name']:
                raise ValueError('invalid source area')
            codes[c]=dict(name=r['country_name'],iso2=r['country_iso2'] or None,iso3=r['country_iso3'] or None)
    pairs={}
    count=0;last=None
    with open(csv_path,encoding='utf-8',newline='') as f:
        reader=csv.reader(f)
        if next(reader)!=['t','i','j','k','v','q']:
            raise ValueError('unexpected BACI header')
        for t,i,j,k,v,q in reader:
            if t!='2023' or i not in codes or j not in codes or i==j or len(k)!=6 or not k.isascii() or not k.isdigit():
                raise ValueError('invalid product observation')
            key=(int(i),int(j),k)
            if last is not None and key<=last:
                raise ValueError('non-increasing product key: '+str((last,key)))
            last=key
            value=dollars(v)
            p=pairs.setdefault((i,j),[0,0]);p[0]+=value;p[1]+=1;count+=1
    used={c for pair in pairs for c in pair}
    records=[[i,j,*v] for (i,j),v in sorted(pairs.items(),key=lambda x:(int(x[0][0]),int(x[0][1])))]
    return dict(schema='civilization_os_baci_pairs_v1',year=2023,version='202601',hs='HS22',unit='current_USD_FOB',source_url=SOURCE,
      source_csv_sha256=CSV_SHA,source_codes_sha256=CODES_SHA,retrieved_date='2026-12-07',
      attribution='CEPII, BACI: International Trade Database at the Product-Level, HS22, version 202601; Gaulier and Zignago (2010), CEPII Working Paper 2010-23.',
      license='Etalab Open Licence 2.0',license_url='https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
      methodology_url='https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37',
      notes='Sum of harmonized product-level values (integer USD after checked floating-point noise removal) for each ordered publisher statistical pair, nominal FOB USD. No services, no quantities, no physical routes, no geometry equivalence. Missing pairs are not zero. Source trade estimates reconcile mirror reports; no independent importer/exporter values in this catalog.',
      product_rows=count,pair_count=len(records),area_count=len(used),codes={c:codes[c] for c in sorted(used,key=int)},
      row_fields=['exporter_code','importer_code','value_USD','product_rows'],rows=records)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('csv');p.add_argument('codes');p.add_argument('output');a=p.parse_args()
    d=normalize(a.csv,a.codes)
    b=(json.dumps(d,ensure_ascii=True,allow_nan=False,separators=(',',':'))+'\n').encode()
    Path(a.output).write_bytes(b)
    print('product rows',d['product_rows'],'pairs',d['pair_count'],'areas',d['area_count'],'bytes',len(b),'sha256',hashlib.sha256(b).hexdigest(),flush=True)
    print('Spain', [r for r in d['rows'] if r[:2] in [['724','251'],['251','724']]],flush=True)
