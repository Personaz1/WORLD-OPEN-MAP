"""Private, bounded streaming reader for numbered Pleiades classic-ZIP member layouts."""
import argparse, datetime as dt, hashlib, json, os, re, stat, struct, tempfile, time, zipfile, zlib
from pathlib import Path
from fetch_pleiades_sample import COMMIT, DOI, LICENSE, CITE, encode, project, record_path, validate_pos

MiB=1024**2
DEFAULTS={"archive_bytes":384*MiB,"central_bytes":24*MiB,"central_entries":55000,
          "member_bytes":8*MiB,"expanded_bytes":64*MiB,"json_members":1000}
CEILINGS={"archive_bytes":512*MiB,"central_bytes":32*MiB,"central_entries":65534,
          "member_bytes":16*MiB,"expanded_bytes":1024*MiB,"json_members":65534}
EOCD=struct.Struct("<4s4H2LH")

def eocd(f,size,limits):
    """Bound allocation of ZipFile's central-directory metadata before it parses."""
    n=min(size,65557); f.seek(size-n); chunk=f.read(n)
    at=len(chunk)
    while True:
        at=chunk.rfind(b"PK\x05\x06",0,at)
        if at<0:raise ValueError("classic ZIP end record not found")
        if at+EOCD.size<=len(chunk):
            vals=EOCD.unpack_from(chunk,at)
            if at+EOCD.size+vals[-1]==len(chunk):break
    _,disk,cd_disk,on_disk,count,cd_size,offset,_=vals
    if disk or cd_disk or on_disk!=count or count==65535 or cd_size==0xffffffff or offset==0xffffffff:
        raise ValueError("multi-disk/ZIP64 archive outside pilot contract")
    if count>limits["central_entries"] or cd_size>limits["central_bytes"]:
        raise ValueError("central entry/byte ceiling exceeded")
    if offset+cd_size!=size-n+at or count*46>cd_size:
        raise ValueError("central directory bounds/count mismatch")
    # Walk central headers before ZipFile constructs an object index: do not trust EOCD count alone.
    f.seek(offset); consumed=0; observed=0
    while consumed<cd_size:
        h=f.read(46)
        if len(h)!=46 or h[:4]!=b"PK\x01\x02":
            raise ValueError("invalid bounded central member header")
        path_len,extra_len,comment_len=struct.unpack_from("<3H",h,28)
        start_disk=struct.unpack_from("<H",h,34)[0]
        local_offset=struct.unpack_from("<L",h,42)[0]
        comp,uncomp=struct.unpack_from("<2L",h,20)
        if start_disk or local_offset>=offset or 0xffffffff in (uncomp,comp) or not path_len or path_len>300:
            raise ValueError("unsupported central member fields")
        delta=46+path_len+extra_len+comment_len
        consumed+=delta;observed+=1
        if consumed>cd_size or observed>count:raise ValueError("central header count/length exceeds declaration")
        f.seek(delta-46,1)
    if observed!=count:raise ValueError("central member count differs from EOCD")
    return count,cd_size

def safe_name(name):
    if not isinstance(name,str) or not name or len(name)>300 or name.startswith("/") or re.search(r"[\\:\x00-\x1f\x7f]",name):
        raise ValueError("unsafe ZIP member name")
    if any(v in ("",".","..") for v in name.rstrip("/").split("/")):
        raise ValueError("unsafe ZIP path component")
    return name.rstrip("/")

def place_id_from_member(name):
    q=safe_name(name)
    m=re.fullmatch(r"(?:[A-Za-z0-9._-]+/)?data/json/([0-9]/[0-9]/[0-9]/[0-9])/([0-9]{4,10})\.json",q)
    if not m:
        if "/data/json/" in "/"+q and q.endswith(".json"):raise ValueError("malformed candidate place member path")
        return None
    d,i=m.groups()
    if record_path(i)!=d+"/"+i+".json":raise ValueError("member directory and place id disagree")
    return i

def inspect_members(z,count):
    items=[]; seen_paths=set(); seen_ids=set()
    infos=z.infolist()
    if len(infos)!=count:raise ValueError("ZIP index count mismatch")
    for x in infos:
        safe_name(x.orig_filename)
        if x.orig_filename!=x.filename or x.filename in seen_paths:
            raise ValueError("truncated or duplicate ZIP member name")
        seen_paths.add(x.filename)
        fm=stat.S_IFMT(x.external_attr>>16)
        if fm not in (0,stat.S_IFREG,stat.S_IFDIR) or (fm==stat.S_IFDIR and not x.is_dir()):
            raise ValueError("link or nonregular ZIP member")
        if x.flag_bits & 1:raise ValueError("encrypted archive member not accepted")
        if x.is_dir():continue
        i=place_id_from_member(x.filename)
        if i is None:continue
        if i in seen_ids:raise ValueError("duplicate expected place ID in archive")
        if x.compress_type not in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED):raise ValueError("unsupported place compression")
        seen_ids.add(i);items.append((i,x))
    if not items:raise ValueError("no Pleiades JSON members matching the documented layout")
    return items

def box_values(b):
    if b is None:return None
    if len(b)!=4:raise ValueError("bbox must have west south east north")
    validate_pos(list(b[:2]));validate_pos(list(b[2:]))
    if b[1]>b[3]:raise ValueError("bbox latitude inversion")
    return list(b)

def intervals(lo,hi):return [(lo,hi)] if lo<=hi else [(lo,180),(-180,hi)]

def intersects(source,target):
    return not(source[3]<target[1] or target[3]<source[1]) and any(
        min(y,v)>=max(x,u) for x,y in intervals(source[0],source[2]) for u,v in intervals(target[0],target[2]))

def route(v,target):
    b=v["bbox_source"]; p=v["representative_point_source"]
    if b is None and p is None:return "unlocated"
    if target is None:return "selected_unfiltered"
    if b is not None:return "bbox_candidate" if intersects(b,target) else "outside_query"
    q=[p[0],p[1],p[0],p[1]]
    return "representative_point_candidate_not_exact" if intersects(q,target) else "outside_query"

def strict_constant(value):
    raise ValueError(f"non-standard JSON constant: {value}")

def parsed_place(data,wanted):
    x=project(json.loads(data,parse_constant=strict_constant),wanted)
    for rr in x["resource_lists"].values():
        for r in rr:
            for k in ("source_start_year","source_end_year"):
                if r[k] is not None and type(r[k]) is not int:
                    raise ValueError("unexpected source year type")
    return x

def bounded_data(z,info,budget):
    cap=min(budget,info.file_size)
    buf=bytearray()
    with z.open(info) as r:
        # Keep I/O bounded; ZipExtFile also checks member CRC at EOF.
        while True:
            x=r.read(min(65536,cap+1-len(buf)))
            if not x:break
            buf.extend(x)
            if len(buf)>cap:raise ValueError("member delivered more than declared/budgeted")
    if len(buf)!=info.file_size:raise ValueError("member decoded length disagrees with central directory")
    return bytes(buf)

def identity(f):
    d=os.fstat(f.fileno());return d.st_size,d.st_mtime_ns,d.st_ctime_ns,d.st_ino,d.st_dev

def scan(path,checksum,sink,target=None,limits=None):
    if not isinstance(checksum,str) or not re.fullmatch(r"[a-f0-9]{64}",checksum):
        raise ValueError("expected SHA-256 required")
    limits={**DEFAULTS,**(limits or {})}
    if set(limits)!=set(DEFAULTS) or any(type(v)!=int or not 1<=v<=CEILINGS[k] for k,v in limits.items()):
        raise ValueError("unsafe ZIP budget")
    target=box_values(target); t=time.monotonic(); utc=dt.datetime.now(dt.timezone.utc).isoformat()
    fails=[]; consumed=0; attempted=0; valid=0; corrupted=0; stops=[]; counts={}
    def add(k):counts[k]=counts.get(k,0)+1
    with path.open("rb") as f:
        stable=identity(f); size=stable[0]
        if size>limits["archive_bytes"]:raise ValueError("archive byte ceiling exceeded")
        entries,central=eocd(f,size,limits)
        f.seek(0); h=hashlib.sha256(); wire=0
        while True:
            s=f.read(MiB)
            if not s:break
            wire+=len(s)
            if wire>size:raise ValueError("archive grew during checksum")
            h.update(s)
        if wire!=size or h.hexdigest()!=checksum:raise ValueError("archive SHA-256 mismatch")
        with zipfile.ZipFile(f,"r") as z:
            members=inspect_members(z,entries)
            for i,info in members:
                if attempted>=limits["json_members"]:
                    stops.append("json_member_budget");break
                if info.file_size>limits["member_bytes"]:
                    stops.append("per_member_expansion_budget");break
                if consumed+info.file_size>limits["expanded_bytes"]:
                    stops.append("cumulative_expansion_budget");break
                attempted+=1
                # Charge declared size even if CRC/decode fails; failed records cannot erase used budget.
                consumed+=info.file_size
                try:
                    b=bounded_data(z,info,limits["member_bytes"])
                    x=parsed_place(b,i)
                    decision=route(x,target)
                except (ValueError,TypeError,KeyError,AttributeError,RuntimeError,zipfile.BadZipFile,zlib.error) as ex:
                    corrupted+=1
                    if len(fails)<50:fails.append({"place_id":i,"reason":str(ex)[:240]})
                    continue
                valid+=1
                add(decision)
                if decision!="outside_query":
                    sink({"match_kind":decision,"data":x,"source_json_sha256":hashlib.sha256(b).hexdigest(),
                          "source_zip_member":info.filename})
        if identity(f)!=stable:raise ValueError("archive changed during scan")
    complete=not stops and not corrupted and attempted==len(members)
    return {"schema":"civilization_os_pleiades_zip_projection_v1","observed_at_utc":utc,"archive_sha256":checksum,
            "archive_bytes":size,"central_bytes":central,"central_entries":entries,"candidate_json_members":len(members),
            "attempted_members":attempted,"validated_members":valid,"corrupt_or_invalid_members":corrupted,
            "member_errors":fails,"charged_expanded_bytes":consumed,"budget":limits,"stops":stops,
            "bbox_wsen":target,"result_counts":counts,"whole_input_scan_completed":complete,
            "region_completeness_claim":False,
            "region_semantics":"Source bbox intersection or representative point; not exact geometry, coverage of world or census. Unlocated retained.",
            "format_scope":"Local classic ZIP; present membership must separately be verified against a publisher release.",
            "projector_reference_commit":COMMIT,"projector_reference_doi":DOI,"license_reference":LICENSE,"credit_guidance":CITE,
            "elapsed_seconds":round(time.monotonic()-t,4)}

def main():
    q=argparse.ArgumentParser(description=__doc__);q.add_argument("--archive",required=True,type=Path)
    q.add_argument("--sha256",required=True);q.add_argument("--out",required=True,type=Path)
    q.add_argument("--bbox",nargs=4,type=float,metavar=("W","S","E","N"));q.add_argument("--max-members",type=int,default=DEFAULTS["json_members"])
    q.add_argument("--max-expanded-mib",type=int,default=DEFAULTS["expanded_bytes"]//MiB)
    a=q.parse_args()
    if a.out.exists():raise ValueError("choose a new private destination; never overwrite")
    if not a.out.parent.is_dir():raise ValueError("destination parent must exist")
    with tempfile.TemporaryDirectory(prefix="pleiades-private-",dir=a.out.parent) as tmp:
        store=Path(tmp)/"artifact";store.mkdir(mode=0o700)
        with (store/"places.ndjson").open("wb") as fd:
            r=scan(a.archive,a.sha256,lambda x:fd.write(encode_compact(x)),a.bbox,
                   {"json_members":a.max_members,"expanded_bytes":a.max_expanded_mib*MiB})
        (store/"scan.json").write_bytes(encode(r))
        if a.out.exists():raise ValueError("destination was created concurrently")
        os.rename(store,a.out)
    print(json.dumps({k:r[k] for k in ("candidate_json_members","attempted_members","validated_members","result_counts","whole_input_scan_completed","region_completeness_claim","stops")}))
    return 0 if r["whole_input_scan_completed"] else 2

def encode_compact(x):
    return (json.dumps(x,ensure_ascii=False,allow_nan=False,sort_keys=True,separators=(",",":"))+"\n").encode()

if __name__=="__main__":raise SystemExit(main())
