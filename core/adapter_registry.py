"""Discover declarative adapter manifests without executing contributor code."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

ID = re.compile(r"[a-z][a-z0-9_-]{0,63}")

def discover(root):
    root = Path(root)
    result = {}
    for path in sorted(root.glob("*/manifest.json")):
        if path.is_symlink() or path.parent.is_symlink():
            raise ValueError("symlinked adapter manifest")
        with path.open("rb") as stream:
            raw = stream.read(16385)
        if len(raw) > 16384:
            raise ValueError("manifest too large")
        m = json.loads(raw)
        if not isinstance(m, dict) or set(m) != {"version","source_id","url","publisher","terms_url","entrypoint"}:
            raise ValueError("invalid manifest fields")
        sid = m["source_id"]
        if type(m["version"]) is not int or m["version"] != 1 or not isinstance(sid,str) or not ID.fullmatch(sid):
            raise ValueError("invalid manifest identity")
        if sid != path.parent.name or sid in result:
            raise ValueError("source ID collision or directory mismatch")
        for key in ("url","terms_url"):
            u = urlsplit(m[key])
            if u.scheme != "https" or not u.hostname or u.username or u.password:
                raise ValueError("HTTPS source and terms URLs required")
        if not isinstance(m["publisher"],str) or not m["publisher"].strip():
            raise ValueError("publisher required")
        entry = path.parent / "adapter.py"
        if m["entrypoint"] != "adapter.py:parse" or not entry.is_file() or entry.is_symlink():
            raise ValueError("invalid adapter entrypoint")
        result[sid] = m
    return result
