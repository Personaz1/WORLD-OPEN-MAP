"""Parse the reviewed one-month NOAA GML ERDDAP subset."""
import csv
import io
import math

SOURCE_ID = "noaa_gml_co2_monthly"
DAY = "2024-01-01"
DOI = "https://doi.org/10.15138/9N0H-ZH07"
CITATION = ("Lan, X., Tans, P. and K.W. Thoning: Trends in globally-averaged CO2 "
            "determined from NOAA Global Monitoring Laboratory measurements. "
            "Version {capture_month} (month of capture). " + DOI)


def parse(raw, *, capture_month="2026-12"):
    rows = list(csv.reader(io.StringIO(raw.decode("utf-8"), newline=""), strict=True))
    if (rows[:2] != [["time", "average", "average_unc"],
                     ["UTC", "micromol mol-1", "micromol mol-1"]]
            or len(rows) not in (3, 4) or rows[3:] not in ([], [[]])):
        raise ValueError("unexpected NOAA schema, units or row count")
    row = rows[2]
    if len(row) != 3 or row[0] != DAY + "T00:00:00Z":
        raise ValueError("unexpected NOAA reference month")
    value, uncertainty = map(float, row[1:])
    if not (math.isfinite(value) and 0 < value <= 1_000_000
            and math.isfinite(uncertainty) and uncertainty >= 0):
        raise ValueError("invalid or missing NOAA value/uncertainty")
    yield dict(kind="observation", published_at=None, tags=[SOURCE_ID, "co2", "climate"], payload=dict(
        entity_namespace="noaa_gml", entity="global_marine_surface", indicator="average",
        unit="micromol mol-1", definition="Monthly mean dry-air CO2 mole fraction over marine surface sites",
        observation_date=DAY, reference_period_start=DAY, reference_period_end_exclusive="2024-02-01",
        value=value, source_uncertainty=uncertainty, uncertainty_variable="average_unc",
        seasonal_adjustment="not removed", source_dataset="greenhouse_gases_co2_trends_monthly_global",
        estimation_method="NOAA marine surface network global aggregate",
        license="CC0-1.0", attribution=CITATION.format(capture_month=capture_month)))
