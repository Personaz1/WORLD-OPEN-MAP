"""Issue #3: versioned research crosswalk, deliberately separate from pilot exporter."""
import argparse, collections, datetime as dt, json
from pathlib import Path
from ingest_pilot import digest, encode, iso, remote, save

TAG="v5.1.2"
BASE=f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{TAG}/geojson/"
SCALES={"overview":("1:110m",BASE+"ne_110m_admin_0_countries.geojson"),
        "reference":("1:50m",BASE+"ne_50m_admin_0_countries.geojson"),
        "map_units":("1:50m",BASE+"ne_50m_admin_0_map_units.geojson")}
M49="https://unstats.un.org/unsd/methodology/m49/overview/"
NE_DOC="https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/"
EMBER="https://ember-energy.org/data/yearly-electricity-data/"
METH="https://files.ember-energy.org/public-downloads/ember_electricity_data_methodology.pdf"
EURO="https://ec.europa.eu/eurostat/documents/d/energy/electricity_heat-questionnaire_instructions#page=6"
OA="https://ourairports.com/help/data-dictionary.html"
EU_COUNTRIES="https://op.europa.eu/en/web/eu-vocabularies/countries-and-territories"
FR_SCOPE="https://www.insee.fr/fr/metadonnees/definition/c1696"
NO_SCOPE="https://www.ssb.no/en/energi-og-industri/energi/statistikk/elektrisitet/"
FR_PARTS={"GF","GP","MQ","RE","YT"}
KEYS={"energy":("ember_yearly_area_iso3_field","iso3",EMBER),
      "airports":("ourairports_iso_country_field","iso2",OA)}
STATUSES={"exact","unresolved","ambiguous","scope_mismatch"}

def clean_code(x):
    return iso(x,2) or iso(x,3)

def bbox(row):
    g=row["geometry"]; polys=g["coordinates"] if g["type"]=="MultiPolygon" else [g["coordinates"]]
    pts=[p for poly in polys for p in poly[0]]
    return [round(f(v[n] for v in pts),6) for f,n in ((min,0),(min,1),(max,0),(max,1))]

def identify(row):
    p=row["properties"]
    notes=str(p.get("NOTE_BRK") or "")+" "+str(p.get("NOTE_ADM0") or "")
    typ=p.get("TYPE"); sovere=p.get("SOVEREIGNT"); adm=p.get("ADMIN")
    if typ in ("Disputed","Indeterminate") or "Claimed by " in notes or "Disputed" in notes:
        kind="disputed_or_indeterminate_entity"
    elif typ=="Dependency" or (typ=="Country" and sovere and adm and sovere!=adm):
        kind="territory_or_dependency"
    elif typ in ("Country","Sovereign country","Sovereignty"):
        kind="state_in_publisher_model"
    else:
        kind="unknown_in_publisher_model"
    return {"target_id":f"ne:{p['NE_ID']}","publisher_admin_name":adm,"publisher_entity_type":typ,
            "target_kind":kind,"publisher_sovereignty_label":sovere,"publisher_geometry_unit":p.get("GEOUNIT"),
            "publisher_adm0_a3":p.get("ADM0_A3"),"publisher_gu_a3":p.get("GU_A3"),"publisher_su_a3":p.get("SU_A3"),
            "iso2":iso(p.get("ISO_A2"),2),"iso3":iso(p.get("ISO_A3"),3),
            "publisher_iso2_eh_hint":p.get("ISO_A2_EH"),"publisher_iso3_eh_hint":p.get("ISO_A3_EH"),
            "publisher_un_a3":p.get("UN_A3"),"publisher_wikidata_hint":p.get("WIKIDATAID"),
            "publisher_dispute_note":notes.strip() or None,"bbox":bbox(row)}

def idx(p,field):
    v=collections.defaultdict(list)
    for x in p:
        if x.get(field):
            v[x[field]].append(x)
    return v

def pick(layer,code,ref,named):
    key,field,source=KEYS[layer]
    rows=list(ref.get(code,[])); ev=[source,NE_DOC,M49]
    if layer=="energy" and code in ("FRA","NOR","XKX") or layer=="airports" and code in ("FR","NO","XK"):
        country=("France" if code in ("FRA","FR") else "Norway" if code in ("NOR","NO") else "Kosovo")
        rows=named.get(country,[])
        if country=="France" and layer=="energy":
            rationale=("Natural Earth strictly leaves ISO codes unset. Ember documents Eurostat annual generation for France. "
                       "Current Eurostat electricity reporting includes Monaco and the five DROM; equality with this geometry/year is not established. "
                       "Ember also issues some DROM separately; do not aggregate them into FRA without series-specific proof.")
            ev+=[METH,EURO,FR_SCOPE];return "scope_mismatch",rows,rationale,ev
        if country=="France":
            rationale=("OurAirports issues distinct DROM country codes; this Natural Earth France feature includes overseas map units and has no strict FR. "
                       "Do not attach FR airport counts to the combined geometry or collapse separate overseas rows.")
            ev+=[FR_SCOPE,"https://ourairports.com/data/countries.csv"];return "scope_mismatch",rows,rationale,ev
        if country=="Norway":
            if layer=="energy":
                rationale=("Natural Earth Norway contains the Jan Mayen and Svalbard map units and leaves strict ISO unset. "
                           "Ember uses annual Eurostat generation; whether the tested Norwegian series includes those island areas is not established. "
                           "Do not paint NOR as equivalent to the whole polygon.")
                ev+=[METH,EURO,NO_SCOPE]
            else:
                rationale=("OurAirports NO covers distinct source regions including Svalbard (NO-21) and Jan Mayen (NO-22), "
                           "whereas UN M49 distinguishes NO/NOR from SJ/SJM. Natural Earth strict code is unset. "
                           "Join at the source subregion or an approved footprint, not by guessing NO.")
                ev+=["https://ourairports.com/airports/ENSB/","https://ourairports.com/airports/ENJA/"]
            return "scope_mismatch",rows,rationale,ev
        rationale=("XKX (Ember) and XK (OurAirports) are provider aliases here, not official ISO 3166 assignments. "
                   "Natural Earth shows a disputed KOS candidate without strict ISO codes. Preserve identity evidence, "
                   "do not auto-map to that footprint or fold into Serbia.")
        ev+=[EU_COUNTRIES,"https://ourairports.com/airports/BKPR/",METH]
        return "unresolved",rows,rationale,ev
    if len(rows)>1:
        return "ambiguous",rows,"Several target features share the strict source code. No centroid or name tie-break.",ev
    if len(rows)==1:
        return "exact",rows,"Unique literal publisher field match; identifies a join key, not sovereignty or exact footprint equivalence.",ev
    if layer=="airports" and code in FR_PARTS:
        return "scope_mismatch",named.get("France",[]),"Separate overseas source code has no independent country feature in this scale. France is a blocked parent candidate, not an assignment.",ev+[FR_SCOPE]
    return "unresolved",[],("No valid code in source." if not code else "No exact eligible geometry code at this scale. Do not silently drop, impute or join by label."),ev

def load_snapshots(cache,pilot):
    report=json.loads(pilot.read_bytes())
    nums={}
    for layer in KEYS:
        m=report["sources"][layer]["manifest"]; key=m["normalized_sha256"]
        if not isinstance(key,str) or len(key)!=64 or any(x not in "0123456789abcdef" for x in key):
            raise ValueError("invalid pilot content hash")
        b=(cache/"objects"/(key+".json")).read_bytes()
        if digest(b)!=key:
            raise ValueError("pilot asset hash mismatch")
        x=json.loads(b); n=x["records"] if layer=="energy" else x["features"]
        if len(n)!=m["records"]:raise ValueError("pilot asset record count mismatch")
        nums[layer]=(m,n)
    return nums

def group_counts(layer,rows):
    return collections.Counter(r.get("iso3") if layer=="energy" else r["properties"].get("iso2") for r in rows)

def variant(items,raw,url,scale,role):
    if not items or len({x["target_id"] for x in items})!=len(items):
        raise ValueError("empty or duplicate geometry ids")
    sha=digest(raw)
    return {"version_id":f"natural_earth:{TAG}:{scale}:sha256:{sha}","release_tag":TAG,"scale":scale,"role":role,
            "geometry_sha256":sha,"feature_count":len(items),"source_url":url,"source_bytes":len(raw),
            "boundary_model":"Natural Earth de facto; catalogue label is not legal recognition"}

def compose(inputs,geodata,observed):
    all_features={k:[identify(r) for r in json.loads(v)["features"]] for k,v in geodata.items()}
    release={k:variant(all_features[k],geodata[k],SCALES[k][1],SCALES[k][0],k) for k in geodata}
    before,ref=all_features["overview"],all_features["reference"]
    named=idx(ref,"publisher_admin_name"); exact_idx={k:idx(ref,k) for k in ("iso2","iso3")}
    rows=[]; metrics={}; group_key=lambda k:k or ""
    for layer,(m,records) in inputs.items():
        key,field,source=KEYS[layer]; counts=group_counts(layer,records)
        base=idx(before,field); baseline=sum(n for k,n in counts.items() if k and len(base.get(k,[]))==1)
        raw_after=sum(n for k,n in counts.items() if k and len(exact_idx[field].get(k,[]))==1)
        sums=collections.Counter()
        for code,count in sorted(counts.items(), key=lambda it:group_key(it[0])):
            status,targets,reason,evidence=pick(layer,code,exact_idx[field],named)
            assert status in STATUSES
            sums[status]+=count
            rows.append({"layer":layer,"namespace":key,"source_code":code,
                         "source_kind":"statistical_area" if layer=="energy" else "airport_dataset_geographic_code",
                         "target_id":targets[0]["target_id"] if status=="exact" else None,
                         "target_kind":targets[0]["target_kind"] if status=="exact" else None,
                         "candidate_target_ids":[t["target_id"] for t in targets],"geometry_version":release["reference"]["version_id"],
                         "valid_from":None,"valid_to":None,"validity_interval_semantics":"unknown_not_unbounded",
                         "snapshot_observed_at_utc":observed,"match_status":status,"source_record_count":count,
                         "rationale":reason,"evidence_urls":list(dict.fromkeys(evidence+[SCALES['reference'][1]])),
                         "source_snapshot_sha256":m["source_sha256"]})
        metrics[layer]={"total_records":len(records),"baseline_110m_exact_records":baseline,
                        "reference_50m_literal_matches_before_policy":raw_after,
                        "after_50m_exact_records":sums["exact"],
                        "delta_exact":sums["exact"]-baseline,
                        "status_records":{k:sums[k] for k in sorted(STATUSES)},
                        "held_codes":[{"code":x["source_code"],"records":x["source_record_count"],"status":x["match_status"]}
                                      for x in rows if x["layer"]==layer and x["match_status"]!="exact"]}
        assert sum(sums.values())==len(records)
    parts={}
    for country in ("France","Norway","Kosovo"):
        parts[country]=[{"name":r["publisher_geometry_unit"],"code":r["publisher_gu_a3"],"subunit_code":r["publisher_su_a3"],
                         "target_id":r["target_id"]}
                        for r in all_features["map_units"] if r["publisher_admin_name"]==country]
    untouched={
       "boundaries":"Source features; 1:110m overview retained. 1:50m is only the candidate join reference.",
       "earthquakes":"No modern-country assignment; offshore and boundary-point semantics require a separate policy.",
       "history":"Do not assign modern ISO or geopolitical status to a historical location."}
    artifacts={"schema_version":"civilization_os_crosswalk_v1","snapshot_observed_at_utc":observed,
               "release_policy":{"only_exact_has_target_id":True,"validity":"runtime requires explicit version; null dates are unknown, not open ended",
               "entity_types_are_descriptive_not_legal":True,"no_point_in_polygon_or_alias_fallback":True,
               "all_non_exact_rows_remain_in_source_layers":True},
               "geometry_versions":release,"candidate_reference_entities":ref,"reference_evidence_map_units":parts,
               "mappings":rows,"not_assigned":untouched}
    return artifacts,metrics

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache",type=Path,required=True);p.add_argument("--report",type=Path,required=True)
    p.add_argument("--out",type=Path,required=True);p.add_argument("--results",type=Path,required=True)
    p.add_argument("--snapshot-asof",help="Pin snapshot timestamp for byte-identical reproduction")
    args=p.parse_args()
    geo={k:remote(q[1],{},8000000)[1] for k,q in SCALES.items()}
    date=args.snapshot_asof or dt.datetime.now(dt.timezone.utc).isoformat()
    a,metrics=compose(load_snapshots(args.cache,args.report),geo,date)
    packed=encode(a)
    results={"schema_version":"civilization_os_crosswalk_verification_v1","observed_at_utc":date,
             "metrics":metrics,"mapping_rows":len(a["mappings"]),"crosswalk_sha256":digest(packed),
             "geometry_versions":a["geometry_versions"],"position_assignment_for_earthquakes_and_history":False,
             "test_inputs":"Same audited pilot normalized objects for before/after. Only Natural Earth reference scale changes for baseline and candidate."}
    save(args.out,packed);save(args.results,encode(results))
    for k,i in metrics.items(): print(k,i["total_records"],i["baseline_110m_exact_records"],i["after_50m_exact_records"],i["status_records"])

if __name__=="__main__":main()
