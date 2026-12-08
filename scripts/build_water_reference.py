"""Build the pinned Natural Earth cartographic water reference archive."""
import argparse, hashlib, json, math
from pathlib import Path
SPECS=[
 ("river","ne_10m_rivers_lake_centerlines","bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a",1455),
 ("lake","ne_10m_lakes","2d036f53dedec578001c5c30c2959ee7d4eebc1306900fa4367c49929ec8f2d9",1355)]
def build(root):
    records=[];sources={}
    for kind,name,pin,count in SPECS:
        b=(root/(name+".json")).read_bytes()
        if hashlib.sha256(b).hexdigest()!=pin:raise ValueError("Source pin")
        d=json.loads(b);assert len(d["features"])==count
        sources[kind]={"url":"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/"+name+".geojson","sha256":pin,"count":count}
        for i,f in enumerate(d["features"]):
            p,g=f["properties"],f["geometry"]
            if kind=="river":
                assert g["type"]=="MultiLineString";parts=g["coordinates"]
            else:
                assert g["type"] in ("Polygon","MultiPolygon")
                polygons=[g["coordinates"]] if g["type"]=="Polygon" else g["coordinates"]
                parts=[ring for poly in polygons for ring in poly]
            for part in parts:
                assert len(part)>=2 and all(len(x)==2 and all(math.isfinite(v) for v in x) and abs(x[0])<=180 and abs(x[1])<=90 for x in part)
            records.append([kind+":"+str(i),kind,p.get("name") or p.get("name_en"),p["featurecla"],p["scalerank"],p["min_zoom"],p.get("ne_id"),p.get("rivernum"),parts])
    return {"schema":"civilization_os_water_reference_v1","version":"Natural Earth v5.1.2","scale":"1:10m","license":"Public domain","sources":sources,"records":records,"scope":"Cartographic lines and lake boundaries including holes, not measured water level, river discharge, drainage topology or a current operating inventory."}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("source",type=Path);p.add_argument("output",type=Path);a=p.parse_args()
    b=(json.dumps(build(a.source),ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode();a.output.write_bytes(b);print(len(b),hashlib.sha256(b).hexdigest())
