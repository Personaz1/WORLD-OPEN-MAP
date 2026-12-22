"""One BOE law metadata adapter and original-gazette cross-check; stdlib only."""
import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "core"))
from evidence_context import compile_context, evidence, stamp
from evidence_payload import validate_payload

DOC = "BOE-A-2015-10565"
API = f"https://www.boe.es/datosabiertos/api/legislacion-consolidada/id/{DOC}/metadatos"
GAZETTE = f"https://www.boe.es/diario_boe/txt.php?id={DOC}"
ELI = "https://www.boe.es/eli/es/l/2015/10/01/39"
ELI_NS = "http://data.europa.eu/eli/ontology#"
TERMS = "https://www.boe.es/informacion/aviso_legal/index.php"
PUBLISHER = "Agencia Estatal Boletín Oficial del Estado"
LIMIT = 32768


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def get(url, content_type, limit):
    req = Request(url, headers={"Accept": content_type, "User-Agent": "CivilizationOS-BOE-pilot/1.0"})
    with build_opener(NoRedirect()).open(req, timeout=15) as res:
        if res.status != 200 or res.headers.get_content_type() != content_type:
            raise ValueError("unexpected status or response type")
        raw = res.read(limit + 1)
    if len(raw) > limit:
        raise ValueError("response cap exceeded")
    return raw, dict(url=url, status=200, type=content_type, bytes=len(raw), sha256=digest(raw),
                     retrieved_at=datetime.now(timezone.utc).isoformat(timespec="microseconds"))


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def pick(root, path):
    nodes = root.findall(path)
    if len(nodes) != 1 or len(nodes[0]) or not (nodes[0].text or "").strip():
        raise ValueError("missing, duplicate or invalid field: " + path)
    return nodes[0].text


def calendar(raw):
    if not re.fullmatch(r"[0-9]{8}", raw):
        raise ValueError("expected BOE calendar date")
    return datetime.strptime(raw, "%Y%m%d").date().isoformat()


def parse(raw):
    if len(raw) > LIMIT:
        raise ValueError("XML cap exceeded")
    if re.search(r"<!\s*(DOCTYPE|ENTITY)", raw.decode("utf-8-sig"), re.I):
        raise ValueError("XML declarations beyond plain metadata are not allowed")
    root = ET.fromstring(raw)
    if root.tag != "response" or pick(root, "status/code") != "200":
        raise ValueError("unexpected BOE envelope/status")
    nodes = root.findall("data/metadatos")
    if len(nodes) != 1:
        raise ValueError("expected exactly one metadata record")
    m = nodes[0]
    if (pick(m, "identificador"), pick(m, "url_eli"), pick(m, "numero_oficial")) != (DOC, ELI, "39/2015"):
        raise ValueError("unexpected BOE act identity")
    updated = pick(m, "fecha_actualizacion")
    if not re.fullmatch(r"[0-9]{8}T[0-9]{6}Z", updated):
        raise ValueError("unexpected BOE update format")
    datetime.strptime(updated, "%Y%m%dT%H%M%SZ")
    return validate_payload("official_document", dict(
        publisher=PUBLISHER, publisher_home="https://www.boe.es", document_id=DOC,
        title=pick(m, "titulo"), language="es", scope=pick(m, "ambito"), eli=ELI,
        act_date=calendar(pick(m, "fecha_disposicion")),
        gazette_publication_date=calendar(pick(m, "fecha_publicacion")),
        gazette_issue=pick(m, "diario_numero"),
        entry_into_force_date_as_reported=calendar(pick(m, "fecha_vigencia")),
        source_update_raw=updated, source_update_basis="consolidation metadata",
        source_form="informative consolidated metadata, not original gazette text",
        original_gazette=GAZETTE, reuse_terms=TERMS))


class Gazette(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.values = {}
        self.feed(raw.decode("utf-8-sig"))
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            a = dict(attrs)
            self.values.setdefault((a.get("about"), a.get("property")), []).append(a.get("content"))


def compare_original(raw, payload):
    g = Gazette(raw)
    pairs = [("/dof", "id_local", payload["document_id"], "document_id"),
             ("/dof", "date_document", payload["act_date"], "act_date"),
             ("/dof/spa", "date_publication", payload["gazette_publication_date"], "gazette_publication_date")]
    values = {}
    for suffix, property, expected, key in pairs:
        actual, = g.values.get((ELI + suffix, ELI_NS + property), [])
        if actual != expected:
            raise ValueError("original gazette differs: " + key)
        values[key] = actual
    return values


def run(api_raw, receipt):
    if (receipt["url"], receipt["status"], receipt["type"]) != (API, 200, "application/xml"):
        raise ValueError("unexpected metadata receipt")
    if receipt["bytes"] != len(api_raw) or receipt["sha256"] != digest(api_raw):
        raise ValueError("response bytes do not match receipt")
    p = parse(api_raw)
    update = datetime.strptime(p["source_update_raw"], "%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc)
    at = stamp(receipt["retrieved_at"])
    if update > at:
        raise ValueError("reported update after retrieval")
    row = evidence(kind="official_document", source_id="es:boe:consolidated-metadata:" + DOC,
                   url=API, retrieved_at=receipt["retrieved_at"], published_at=None, payload=p,
                   tags=[DOC], raw_sha256=receipt["sha256"])

    def context(cutoff):
        return compile_context([row], question="Which BOE artifact was actually available to this run?",
                               tags=[DOC], as_of=cutoff, max_bytes=4096)

    before, after = context((at - timedelta(microseconds=1)).isoformat()), context(at.isoformat())
    if before["evidence"] or after["evidence"] != [row]:
        raise ValueError("unexpected compiler cutoff behavior")
    return dict(payload=p, before_retrieval=len(before["evidence"]), at_retrieval=len(after["evidence"]),
                envelope_id=row["id"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="One API request and one official gazette request")
    options = parser.parse_args()
    if options.live:
        api_raw, api = get(API, "application/xml", LIMIT)
        raw, official = get(GAZETTE, "text/html", 1_200_000)
        original = compare_original(raw, parse(api_raw))
    else:
        saved = json.loads((HERE / "receipt.json").read_bytes())
        api, official = saved["api"], saved["official"]
        original = saved["original_eli_fields"]
        api_raw = (HERE / "fixture.xml").read_bytes()
    out = run(api_raw, api)
    print(json.dumps(dict(**out, api=api, official=official, original_eli_fields=original,
                          original_bytes_revalidated=options.live), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
