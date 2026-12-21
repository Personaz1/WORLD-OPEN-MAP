"""Fetch a frozen Voteview export bundle, with checksums and fail-closed staging."""
import argparse
import csv
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import tempfile
import urllib.request

BASE = 'https://voteview.com/static/data/out'
REQUIRED = {
    'members': {'congress','chamber','icpsr','party_code'},
    'votes': {'congress','chamber','rollnumber','icpsr','cast_code'},
    'rollcalls': {'congress','chamber','rollnumber','date'},
}
LIMIT = 150_000_000

def download(congress, chamber, output):
    if not 1 <= congress <= 999 or chamber not in {'H','S','HS'}:
        raise ValueError('Invalid congress or chamber')
    output = Path(output)
    if output.exists():
        raise FileExistsError('Refusing to overwrite a frozen dataset')
    output.parent.mkdir(parents=True, exist_ok=True)
    prefix = f'{chamber}{congress:03d}'
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        staging = Path(tmp)/'bundle'
        staging.mkdir()
        files = []
        for kind, fields in REQUIRED.items():
            filename = f'{prefix}_{kind}.csv'
            url = f'{BASE}/{kind}/{filename}'
            path = staging/filename
            digest = hashlib.sha256()
            nbytes = 0
            request = urllib.request.Request(url, headers={'User-Agent':'CivilizationOS-research/0.1'})
            with urllib.request.urlopen(request, timeout=60) as response, path.open('wb') as out:
                while chunk := response.read(65536):
                    nbytes += len(chunk)
                    if nbytes > LIMIT:
                        raise ValueError('Download size limit exceeded')
                    digest.update(chunk)
                    out.write(chunk)
            with path.open(encoding='utf-8-sig', newline='') as f:
                reader = csv.DictReader(f)
                if not fields <= set(reader.fieldnames or []):
                    raise ValueError(f'Unexpected CSV schema: {kind}')
                count = 0
                for row in reader:
                    if int(row['congress']) != congress:
                        raise ValueError('Unexpected congress')
                    if row['chamber'] not in ({'House'} if chamber=='H' else {'Senate'} if chamber=='S' else {'House','Senate','President'}):
                        raise ValueError('Unexpected chamber')
                    count += 1
                if count == 0:
                    raise ValueError('Empty CSV')
            files.append({'kind':kind,'file':filename,'url':url,'sha256':digest.hexdigest(),'bytes':nbytes,'rows':count,
                          'retrieved_at':dt.datetime.now(dt.timezone.utc).isoformat()})
        manifest = {'source':'Voteview','congress':congress,'chamber':chamber,'files':files,
                    'warning':'Retrieval date is not historical availability date. Exclude full-term ideology and post-cutoff features.'}
        (staging/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
        if output.exists():
            raise FileExistsError('Destination appeared during download')
        os.rename(staging, output)
    return manifest

if __name__ == '__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--congress',type=int,default=118)
    p.add_argument('--chamber',choices=['H','S','HS'],default='S')
    p.add_argument('--output',required=True)
    a=p.parse_args()
    print(json.dumps(download(a.congress,a.chamber,a.output),indent=2))
