"""Bounded direct HTTP transport for the two configured providers."""
import http.client
import json
import ssl
import time
from urllib.parse import urlsplit
from intelligence_provider import BASES, MAX_BYTES

ENDPOINTS = frozenset(base + "/chat/completions" for base in BASES.values())


def _post(url, headers, payload, timeout, max_bytes):
    # Private primitive; public transport enforces exact endpoints.
    parts = urlsplit(url)
    deadline = time.monotonic() + timeout
    if parts.scheme == "https":
        conn = http.client.HTTPSConnection(parts.hostname, parts.port,
            timeout=timeout, context=ssl.create_default_context())
    else:
        conn = http.client.HTTPConnection(parts.hostname, parts.port, timeout=timeout)
    try:
        conn.request("POST", parts.path, body=payload, headers=headers)
        response = conn.getresponse()
        status = response.status
        # Never follow redirects or consume error bodies that may contain secrets.
        if status != 200:
            return status, {}
        length = response.getheader("Content-Length")
        if length is not None and (not length.isdecimal() or int(length) > max_bytes):
            raise ValueError("response size")
        chunks = []
        size = 0
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                raise TimeoutError("deadline")
            if conn.sock is not None:
                conn.sock.settimeout(remaining)
            chunk = response.read1(min(65536, max_bytes + 1 - size))
            if not chunk:
                break
            size += len(chunk)
            if size > max_bytes:
                raise ValueError("response size")
            chunks.append(chunk)
        return status, json.loads(b"".join(chunks))
    finally:
        conn.close()


def direct_transport(url, headers, payload, timeout, max_bytes):
    if url not in ENDPOINTS:
        raise ValueError("endpoint not permitted")
    if type(max_bytes) is not int or not 1 <= max_bytes <= MAX_BYTES:
        raise ValueError("invalid response limit")
    if type(timeout) not in (int, float) or not 0 < timeout <= 120:
        raise ValueError("invalid timeout")
    if not isinstance(payload, bytes) or len(payload) > MAX_BYTES:
        raise ValueError("invalid payload")
    return _post(url, headers, payload, timeout, max_bytes)
