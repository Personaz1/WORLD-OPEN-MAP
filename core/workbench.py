"""Compile an annual comparison from the packaged World Bank reference series."""
import argparse
import sys
from urllib.parse import parse_qs

from evidence_context import canonical, compile_context, stamp
from reference_series import ReferenceSeries

DEFAULT_BYTES = 524288
MAX_BYTES = 1048576


def catalog(series):
    return dict(version=1, first=series.first, last=series.last, entities=series.entities,
                regions=series.region_codes, metrics=series.metrics, max_entities=4, max_bytes=MAX_BYTES)


def compare(series, entities, indicator, start, end, *, as_of=None, max_bytes=DEFAULT_BYTES):
    if (not 1 <= len(entities) <= 4 or len(set(entities)) != len(entities)
            or any(code not in series.entities for code in entities)):
        raise ValueError("Choose one to four distinct economy codes from the catalog")
    if indicator not in series.metrics:
        raise ValueError("Unknown indicator")
    if (type(start) is not int or type(end) is not int
            or not series.first <= start <= end <= series.last):
        raise ValueError("Invalid reference years")
    if type(max_bytes) is not int or not 1 <= max_bytes <= MAX_BYTES:
        raise ValueError("Invalid byte budget")

    metric = series.metrics[indicator]
    if as_of is None:
        as_of = metric["available_at"]
    available = stamp(as_of) >= stamp(metric["available_at"])
    scope = dict(indicator=indicator, entities=list(entities), start=start, end=end,
                 status="available" if available else "unavailable_at_cutoff")
    rows = []
    if available:
        rows = list(series.records(entities, [indicator], start, end))
        missing = {code: set(range(start, end + 1)) for code in entities}
        for row in rows:
            p = row["payload"]
            if (p["indicator"] != indicator or p["unit"] != metric["unit"]
                    or p["entity"] not in missing or p["year"] not in missing[p["entity"]]
                    or stamp(row["retrieved_at"]) > stamp(as_of)):
                raise ValueError("Duplicate or out-of-scope reference observation")
            missing[p["entity"]].remove(p["year"])
        # Gaps describe the source before packing. Omitted rows still exist.
        scope.update(source=metric, missing_years={k: sorted(v) for k, v in missing.items()})

    order = {code: i for i, code in enumerate(entities)}

    def rank(row):
        p = row["payload"]
        return -p["year"], order[p["entity"]]

    return compile_context(rows, question=f"Compare {indicator} for {', '.join(entities)}, {start}–{end}",
                           tags=[indicator], as_of=as_of, max_bytes=max_bytes,
                           strict_payloads=True, metadata=scope, rank_key=rank)


def from_query(series, query):
    fields = parse_qs(query, keep_blank_values=True, max_num_fields=10, strict_parsing=True)
    required = {"entity", "indicator", "start", "end"}
    if (not required.issubset(fields) or set(fields) - required - {"as_of", "max_bytes"}
            or any(len(v) != 1 for k, v in fields.items() if k != "entity")):
        raise ValueError("Required: entity, indicator, start, end. Optional: as_of, max_bytes")
    return compare(series, fields["entity"], fields["indicator"][0],
                   int(fields["start"][0]), int(fields["end"][0]),
                   as_of=fields.get("as_of", [None])[0],
                   max_bytes=int(fields.get("max_bytes", [DEFAULT_BYTES])[0]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalog", action="store_true")
    parser.add_argument("--entity", action="append", help="Repeat for each economy, e.g. ESP")
    parser.add_argument("--indicator", help="WDI code, e.g. SP.POP.TOTL")
    parser.add_argument("--start", type=int)
    parser.add_argument("--end", type=int)
    parser.add_argument("--as-of", help="ISO timestamp with timezone, defaults to snapshot availability")
    parser.add_argument("--max-bytes", type=int, default=DEFAULT_BYTES)
    args = parser.parse_args()
    series = ReferenceSeries()
    try:
        if args.catalog:
            result = catalog(series)
        else:
            result = compare(series, args.entity or [], args.indicator, args.start, args.end,
                             as_of=args.as_of, max_bytes=args.max_bytes)
    except ValueError as exc:
        parser.error(str(exc))
    sys.stdout.buffer.write(canonical(result).encode("utf-8"))


if __name__ == "__main__":
    main()
